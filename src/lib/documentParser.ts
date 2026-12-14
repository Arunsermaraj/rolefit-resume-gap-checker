/**
 * Single source of truth for turning an uploaded resume file into plain text.
 * Everything runs in the browser — no file contents are uploaded anywhere.
 *
 * This replaces three older, divergent parsers (an inline one in
 * InputWorkspace plus the unused lib/parser.ts and lib/fileParser.ts).
 */

export interface ParsedResumeFile {
  text: string;
  warning?: string;
}

const SUPPORTED_EXTENSIONS = [
  '.pdf',
  '.docx',
  '.tex',
  '.latex',
  '.rtf',
  '.html',
  '.htm',
  '.json',
  '.txt',
  '.md',
];

function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseLatexToPlainText(rawTex: string): string {
  let tex = rawTex
    .replace(/%.*$/gm, '')
    .replace(/\\documentclass(\[[^\]]*\])?\{[^}]*\}/g, '')
    .replace(/\\usepackage(\[[^\]]*\])?\{[^}]*\}/g, '')
    .replace(/\\begin\{document\}/g, '')
    .replace(/\\end\{document\}/g, '')
    .replace(/\\section\*?\{([^}]*)\}/g, '\n\n$1\n')
    .replace(/\\subsection\*?\{([^}]*)\}/g, '\n$1\n')
    .replace(/\\href\{[^}]*\}\{([^}]*)\}/g, '$1')
    .replace(/\\url\{([^}]*)\}/g, '$1')
    .replace(
      /\\(?:textbf|textit|emph|underline|textsc|large|Large|LARGE|huge|Huge)\{([^}]*)\}/g,
      '$1'
    )
    .replace(/\\item\b/g, '\n• ')
    .replace(/\\\\/g, '\n')
    .replace(/\\begin\{[^}]*\}(\[[^\]]*\])?/g, '\n')
    .replace(/\\end\{[^}]*\}/g, '\n')
    .replace(/\\([&%$#_{}])/g, '$1')
    .replace(/\\[a-zA-Z]+\*?(\[[^\]]*\])?(\{[^}]*\})?/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!tex) tex = rawTex.trim();
  return tex;
}

function parseRtfToPlainText(rawRtf: string): string {
  return rawRtf
    .replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|header|footer)[\s\S]*?\}/g, ' ')
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\line/g, '\n')
    .replace(/\\tab/g, ' ')
    .replace(/\\'[0-9a-fA-F]{2}/g, ' ')
    .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseHtmlToPlainText(rawHtml: string): string {
  if (typeof window === 'undefined') return rawHtml;
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
  doc.querySelectorAll('script, style').forEach((el) => el.remove());
  return (doc.body?.innerText || doc.body?.textContent || '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseJsonToPlainText(rawJson: string): string {
  try {
    const data = JSON.parse(rawJson) as Record<string, unknown>;
    const lines: string[] = [];

    const visit = (node: unknown, depth = 0) => {
      if (node === null || node === undefined) return;
      if (typeof node === 'string' || typeof node === 'number' || typeof node === 'boolean') {
        lines.push(String(node));
        return;
      }
      if (Array.isArray(node)) {
        node.forEach((item) => visit(item, depth + 1));
        return;
      }
      if (typeof node === 'object') {
        for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
          if (depth === 0) lines.push(`\n${key.toUpperCase()}`);
          visit(val, depth + 1);
        }
      }
    };

    visit(data);
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  } catch {
    return rawJson.trim();
  }
}

/**
 * PDF text extraction that preserves visual line breaks.
 * Joining every text item with a space (the old behaviour) produced one giant
 * line, which made section detection impossible and inflated ATS scores.
 */
async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  // Self-hosted worker: no third-party CDN request, works offline, and matches
  // the installed pdfjs-dist version (public/pdf.worker.min.mjs).
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    let currentLine = '';
    let lastY: number | null = null;
    const lines: string[] = [];

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const textItem = item as {
        str: string;
        transform?: number[];
        hasEOL?: boolean;
      };
      const str = textItem.str;
      const y = Array.isArray(textItem.transform)
        ? Math.round(textItem.transform[5])
        : null;

      if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = str;
      } else {
        const needsSpace =
          currentLine.length > 0 &&
          !currentLine.endsWith(' ') &&
          !str.startsWith(' ') &&
          !/^[,.;:)]/.test(str);
        currentLine += (needsSpace ? ' ' : '') + str;
      }

      if (textItem.hasEOL) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = '';
        lastY = null;
      } else if (y !== null) {
        lastY = y;
      }
    }

    if (currentLine.trim()) lines.push(currentLine.trim());
    pageTexts.push(lines.join('\n'));
  }

  return pageTexts.join('\n');
}

/** DOCX parsing via mammoth handles ZIP data descriptors, ZIP64 and Word XML. */
async function extractDocxText(file: File): Promise<string> {
  const mammoth = await import('mammoth');
  const result = await mammoth.extractRawText({
    arrayBuffer: await file.arrayBuffer(),
  });
  return result.value || '';
}

/**
 * Parse an uploaded resume into plain text.
 * Throws a user-facing Error for unsupported files and unreadable documents.
 */
export async function parseResumeFile(file: File): Promise<ParsedResumeFile> {
  const lower = file.name.toLowerCase();
  const ext = SUPPORTED_EXTENSIONS.find((candidate) => lower.endsWith(candidate));

  if (!ext) {
    throw new Error(
      `Unsupported file "${file.name}". Upload a PDF, DOCX, TXT, MD, TEX, RTF, HTML, or JSON resume.`
    );
  }

  let text = '';
  let lowTextHint = 'Little text was detected in this file. Paste your resume text directly if needed.';

  try {
    if (ext === '.pdf') {
      text = await extractPdfText(file);
      lowTextHint =
        'This PDF appears to be scanned or image-based. Paste your resume text manually for accurate matching.';
    } else if (ext === '.docx') {
      text = await extractDocxText(file);
      lowTextHint =
        'Little text was detected in this DOCX. Paste your resume text directly if needed.';
    } else {
      const raw = await file.text();
      if (ext === '.tex' || ext === '.latex') text = parseLatexToPlainText(raw);
      else if (ext === '.rtf') text = parseRtfToPlainText(raw);
      else if (ext === '.html' || ext === '.htm') text = parseHtmlToPlainText(raw);
      else if (ext === '.json') text = parseJsonToPlainText(raw);
      else text = raw;
    }
  } catch (cause) {
    throw new Error(`Could not read "${file.name}". Try pasting your resume text instead.`, {
      cause,
    });
  }

  const cleaned = normalizeExtractedText(text);
  return {
    text: cleaned,
    warning: cleaned.length < 40 ? lowTextHint : undefined,
  };
}
