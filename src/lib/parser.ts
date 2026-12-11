import mammoth from 'mammoth';

export interface ParsedDocument {
  text: string;
  wordCount: number;
  charCount: number;
  fileName?: string;
  warning?: string;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function buildTextStats(text: string, fileName?: string, warning?: string): ParsedDocument {
  return {
    text,
    wordCount: countWords(text),
    charCount: text.length,
    fileName,
    warning,
  };
}

async function parsePdfFile(file: File): Promise<ParsedDocument> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    pageTexts.push(strings.join(' '));
  }

  const combined = pageTexts.join('\n\n').replace(/[ \t]+/g, ' ').trim();

  if (!combined) {
    return buildTextStats(
      '',
      file.name,
      'No selectable text found in this PDF (it may be a scanned image). Paste your resume text directly or use a text-based PDF.'
    );
  }

  return buildTextStats(combined, file.name);
}

async function parseDocxFile(file: File): Promise<ParsedDocument> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  const cleaned = (result.value || '').replace(/\n{3,}/g, '\n\n').trim();

  if (!cleaned) {
    return buildTextStats(
      '',
      file.name,
      'Could not extract text from this DOCX file. Try pasting your resume text manually.'
    );
  }

  return buildTextStats(cleaned, file.name);
}

async function parsePlainTextFile(file: File): Promise<ParsedDocument> {
  const raw = await file.text();
  const cleaned = raw.replace(/\r\n/g, '\n').trim();
  return buildTextStats(cleaned, file.name);
}

export async function parseResumeFile(file: File): Promise<ParsedDocument> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
    return parsePdfFile(file);
  }

  if (
    lowerName.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return parseDocxFile(file);
  }

  if (lowerName.endsWith('.txt') || file.type.startsWith('text/')) {
    return parsePlainTextFile(file);
  }

  throw new Error('Unsupported file format. Please upload a PDF, DOCX, or TXT file.');
}