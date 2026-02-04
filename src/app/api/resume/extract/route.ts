import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { promisify } from "util";

const execAsync = promisify(require("child_process").exec);

// Use pdftotext if available (poppler-utils), fallback to pdf2json
async function extractPdfText(buffer: Buffer): Promise<string> {
  // Try pdftotext first (more reliable)
  try {
    const { stdout } = await execAsync("which pdftotext");
    if (stdout.trim()) {
      const fs = await import("fs");
      const os = await import("os");
      const path = await import("path");
      
      const tmpDir = os.tmpdir();
      const inputPath = path.join(tmpDir, `input-${Date.now()}.pdf`);
      const outputPath = path.join(tmpDir, `output-${Date.now()}.txt`);
      
      await fs.promises.writeFile(inputPath, buffer);
      
      try {
        await execAsync(`pdftotext "${inputPath}" "${outputPath}"`);
        const text = await fs.promises.readFile(outputPath, "utf-8");
        
        // Cleanup
        await fs.promises.unlink(inputPath).catch(() => {});
        await fs.promises.unlink(outputPath).catch(() => {});
        
        if (text.trim().length > 20) {
          return text;
        }
      } catch {
        // Cleanup on error
        await fs.promises.unlink(inputPath).catch(() => {});
      }
    }
  } catch {
    // pdftotext not available, continue to fallback
  }

  // Fallback to pdf2json
  const PDFParser = (await import("pdf2json")).default;
  
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser();
    
    pdfParser.on("pdfParser_dataError", (errData: any) => {
      reject(new Error(errData.parserError || "PDF parsing failed"));
    });
    
    pdfParser.on("pdfParser_dataReady", (pdfData: any) => {
      let text = "";
      if (pdfData.Pages) {
        for (const page of pdfData.Pages) {
          if (page.Texts) {
            for (const textItem of page.Texts) {
              if (textItem.R) {
                for (const r of textItem.R) {
                  if (r.T) {
                    text += decodeURIComponent(r.T) + " ";
                  }
                }
              }
            }
          }
          text += "\n";
        }
      }
      resolve(text);
    });
    
    pdfParser.parseBuffer(buffer);
  });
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
      text = await extractPdfText(buffer);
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
