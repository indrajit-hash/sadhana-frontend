import { NextRequest, NextResponse } from "next/server";

async function extractPdfText(buffer: Buffer): Promise<string> {
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");

  const data = new Uint8Array(buffer);
  const doc = await pdfjsLib.getDocument({ data, useSystemFonts: true }).promise;

  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();

    // Reconstruct text with spacing using transform positions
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
        // New line detected (Y position changed)
        pages.push(line.trimEnd());
        line = item.str;
      } else if (lastY !== null && x > lastEndX + 2) {
        // Gap between items on the same line → insert space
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

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = file.name.toLowerCase();
    let text = "";

    if (fileName.endsWith(".pdf")) {
      try {
        text = await extractPdfText(buffer);
      } catch (pdfError: any) {
        console.error("PDF extraction error:", pdfError);
        return NextResponse.json(
          { error: "Could not parse PDF. The file may be corrupted or password-protected." },
          { status: 422 }
        );
      }
    } else if (fileName.endsWith(".docx") || fileName.endsWith(".doc")) {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      text = result.value;
    } else {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload a PDF or DOCX file." },
        { status: 400 }
      );
    }

    // Clean up extracted text
    text = text
      .replace(/\r\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]+/g, " ")
      .trim();

    if (!text || text.length < 20) {
      return NextResponse.json(
        {
          error:
            "Could not extract text. The file may be scanned or image-based.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ text, charCount: text.length });
  } catch (err: any) {
    console.error("Resume extraction error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to extract text from resume" },
      { status: 500 }
    );
  }
}
