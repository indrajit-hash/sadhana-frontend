import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const supabase = createAdminClient();
  try {
    const formData = await request.formData();

    // 1. Validate required fields
    const fullName = formData.get("full_name") as string;
    const email = formData.get("email") as string;
    const phone = formData.get("phone") as string;
    const jrId = formData.get("job_requisition_id") as string;
    const resumeFile = formData.get("resume") as File | null;

    if (!fullName?.trim() || !email?.trim() || !jrId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // 2. Verify JR is published
    const { data: jr } = await supabase
      .from("job_requisitions")
      .select("id, organization_id, jr_number, position_name_text, published_on_website")
      .eq("id", jrId)
      .eq("published_on_website", true)
      .single();

    if (!jr) {
      return NextResponse.json({ error: "Position not found or no longer available" }, { status: 404 });
    }

    // 3. Extract resume text if file provided
    let resumeText = "";
    if (resumeFile && resumeFile.size > 0) {
      try {
        const buffer = Buffer.from(await resumeFile.arrayBuffer());
        const fileName = resumeFile.name.toLowerCase();

        if (fileName.endsWith(".pdf")) {
          const PDFParser = (await import("pdf2json")).default;
          const text = await new Promise<string>((resolve, reject) => {
            const pdfParser = new PDFParser();
            pdfParser.on("pdfParser_dataError", (errData: any) => {
              reject(new Error(errData.parserError || "PDF parsing failed"));
            });
            pdfParser.on("pdfParser_dataReady", (pdfData: any) => {
              let extracted = "";
              if (pdfData.Pages) {
                for (const page of pdfData.Pages) {
                  if (page.Texts) {
                    for (const textItem of page.Texts) {
                      if (textItem.R) {
                        for (const r of textItem.R) {
                          if (r.T) {
                            try {
                              extracted += decodeURIComponent(r.T) + " ";
                            } catch {
                              extracted += r.T + " ";
                            }
                          }
                        }
                      }
                    }
                  }
                  extracted += "\n";
                }
              }
              resolve(extracted);
            });
            pdfParser.parseBuffer(buffer);
          });
          resumeText = text;
        } else if (fileName.endsWith(".docx") || fileName.endsWith(".doc")) {
          const mammoth = await import("mammoth");
          const result = await mammoth.extractRawText({ buffer });
          resumeText = result.value;
        }

        resumeText = resumeText
          .replace(/\r\n/g, "\n")
          .replace(/\n{3,}/g, "\n\n")
          .replace(/[ \t]+/g, " ")
          .trim();
      } catch (e) {
        console.error("Resume text extraction failed:", e);
        // Continue without extracted text
      }
    }

    // 4. Insert candidate
    const candidatePayload = {
      organization_id: jr.organization_id,
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone?.trim() || null,
      city_of_residence: (formData.get("city_of_residence") as string)?.trim() || null,
      country_of_residence: (formData.get("country_of_residence") as string)?.trim() || null,
      years_experience: formData.get("years_experience") ? parseFloat(formData.get("years_experience") as string) : null,
      current_ctc_lpa: formData.get("current_ctc_lpa") ? parseFloat(formData.get("current_ctc_lpa") as string) : null,
      tech_stack: (formData.get("tech_stack") as string)?.trim() || null,
      linkedin_url: (formData.get("linkedin_url") as string)?.trim() || null,
      highest_qualification: (formData.get("highest_qualification") as string)?.trim() || null,
      about_self: (formData.get("about_self") as string)?.trim() || null,
      resume_text: resumeText || null,
      source_name: "Website Application",
      general_status: "New",
      suitable_for_jr: jr.jr_number,
    };

    const { data: candidate, error: candidateError } = await supabase
      .from("candidates")
      .insert(candidatePayload)
      .select("id")
      .single();

    if (candidateError) {
      console.error("Candidate insert error:", candidateError);
      return NextResponse.json({ error: "Failed to submit application" }, { status: 500 });
    }

    // 5. Upload resume to storage
    if (resumeFile && resumeFile.size > 0 && candidate) {
      const sanitizedName = resumeFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath = `${candidate.id}/${Date.now()}-${sanitizedName}`;
      const { error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(filePath, resumeFile);
      if (!uploadError) {
        const { data: urlData } = supabase.storage.from("resumes").getPublicUrl(filePath);
        await supabase.from("candidates").update({ resume_url: urlData.publicUrl }).eq("id", candidate.id);
      }
    }

    // 6. Create candidate_application record
    await supabase.from("candidate_applications").insert({
      organization_id: jr.organization_id,
      candidate_id: candidate.id,
      job_requisition_id: jr.id,
      position_name: jr.position_name_text,
      status: "New",
      applied_at: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, candidateId: candidate.id });
  } catch (err) {
    console.error("Application submission error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
