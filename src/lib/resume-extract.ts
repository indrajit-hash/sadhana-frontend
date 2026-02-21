/**
 * Shared resume text extraction utilities.
 * Used by /api/resume/extract (client uploads) and /api/cron/resume-process (background).
 */

export async function extractPdfText(buffer: Buffer): Promise<string> {
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");

  const data = new Uint8Array(buffer);
  const doc = await pdfjsLib.getDocument({ data, useSystemFonts: true }).promise;

  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();

    let lastY: number | null = null;
    let lastEndX = 0;
    let line = "";

    for (const item of content.items) {
      if (!("str" in item)) continue;
      const tx = (item as any).transform;
      const x = tx ? tx[4] : 0;
      const y = tx ? tx[5] : 0;
      const width = (item as any).width || 0;

      if (lastY !== null && Math.abs(y - lastY) > 2) {
        pages.push(line.trimEnd());
        line = item.str;
      } else if (lastY !== null && x > lastEndX + 2) {
        line += " " + item.str;
      } else {
        line += item.str;
      }
      lastY = y;
      lastEndX = x + width;
    }
    if (line) pages.push(line.trimEnd());
    pages.push(""); // page break
  }

  return pages.join("\n");
}

export async function extractDocxText(buffer: Buffer): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

export function cleanExtractedText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}

/**
 * Extract text from a resume buffer. Dispatches to PDF or DOCX handler
 * based on filename extension. Returns cleaned text.
 */
export async function extractResumeText(
  buffer: Buffer,
  filename: string
): Promise<string> {
  const lower = filename.toLowerCase();
  let raw = "";

  if (lower.endsWith(".pdf")) {
    raw = await extractPdfText(buffer);
  } else if (lower.endsWith(".docx") || lower.endsWith(".doc")) {
    raw = await extractDocxText(buffer);
  }

  return cleanExtractedText(raw);
}
