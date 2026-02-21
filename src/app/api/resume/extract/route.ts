import { NextRequest, NextResponse } from "next/server";
import { extractResumeText } from "@/lib/resume-extract";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = file.name.toLowerCase();

    if (!fileName.match(/\.(pdf|docx|doc)$/)) {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload a PDF or DOCX file." },
        { status: 400 }
      );
    }

    const text = await extractResumeText(buffer, fileName);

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
