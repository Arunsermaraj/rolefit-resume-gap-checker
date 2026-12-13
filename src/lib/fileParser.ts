export interface ParsedFileResult {
  text: string;
  fileName: string;
  warning?: string;
}

export async function parseResumeFile(file: File): Promise<ParsedFileResult> {
  const fileName = file.name;
  const lower = fileName.toLowerCase();

  if (lower.endsWith('.txt') || lower.endsWith('.md')) {
    const text = await file.text();
    return {
      text: normalizeExtractedText(text),
      fileName,
    };
  }

  if (lower.endsWith('.docx')) {
    const mammoth = await import('mammoth');
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    const cleaned = normalizeExtractedText(result.value || '');
    return {
      text: cleaned,
      fileName,
      warning:
        cleaned.length < 40
          ? 'Little text was detected in this DOCX. Paste your resume text directly if needed.'
          : undefined,
    };
  }

  if (lower.endsWith('.pdf')) {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
    const pdf = await loadingTask.promise;

    const pageTexts: string[] = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();

      let currentLine = '';
      let lastY: number | null = null;
      const lines: string[] = [];

      for (const item of content.items) {
        if (!('str' in item)) continue;
        const textItem = item as { str: string; transform?: number[]; hasEOL?: boolean };
        const str = textItem.str;
        const y = Array.isArray(textItem.transform) ? Math.round(textItem.transform[5]) : null;

        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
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

      if (currentLine.trim()) {
        lines.push(currentLine.trim());
      }

      pageTexts.push(lines.join('\n'));
    }

    const combined = normalizeExtractedText(pageTexts.join('\n'));
    return {
      text: combined,
      fileName,
      warning:
        combined.length < 40
          ? 'This PDF appears to be scanned or image-based. Paste your resume text manually for accurate matching.'
          : undefined,
    };
  }

  throw new Error('Unsupported file format. Please upload a PDF, DOCX, TXT, or MD file.');
}

function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/Arun Sermaraj B\s*[—-]?\s*Resume/gi, '')
    .replace(/Page \d+ of \d+/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}