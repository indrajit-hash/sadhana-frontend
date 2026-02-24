import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { extractResumeText } from "@/lib/resume-extract";
import { extractJson } from "@/lib/llm-utils";
import OpenAI from "openai";
import type { ParsedResume } from "@/lib/resume-parse-types";

export const maxDuration = 120;

const PARSE_PROMPT = `You are a resume parser. Extract structured information from the resume text below.

Output format (respond ONLY with this JSON, nothing else):
{
  "full_name": "John Doe",
  "email": "john@example.com",
  "phone": "+91 98765 43210",
  "city_of_residence": "Bangalore",
  "country_of_residence": "India",
  "linkedin_url": "https://linkedin.com/in/johndoe",
  "github_id": "johndoe",
  "dob": "1990-05-15",
  "languages_known": "English, Hindi, Kannada",
  "highest_qualification": "B.Tech Computer Science",
  "educational_qualification": "B.Tech Computer Science from IIT Delhi, 2012",
  "tech_stack": "React, Node.js, TypeScript, PostgreSQL, AWS",
  "years_experience": 8
}

Rules:
- Return null for any field that cannot be confidently extracted. Never guess.
- full_name: Extract the candidate's full name
- email: Look for email addresses
- phone: Include country code if present
- city_of_residence: Current city. Normalize: Bengaluru→Bangalore, Bombay→Mumbai
- country_of_residence: Current country
- linkedin_url: Full LinkedIn URL if found
- github_id: Just the username, not the full URL
- dob: Date of birth in YYYY-MM-DD format. Return null if only age is mentioned.
- languages_known: Comma-separated list of languages
- highest_qualification: Highest degree
- educational_qualification: Fuller education details if available
- tech_stack: Comma-separated list of technologies, frameworks, tools, languages
- years_experience: Total years of professional experience as a number

Respond with ONLY the JSON object. No markdown, no code fences, no explanation.`;

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();

  // Find candidates with a resume uploaded but not yet processed
  const { data: candidates, error: fetchError } = await supabase
    .from("candidates")
    .select("id, resume_url")
    .not("resume_url", "is", null)
    .is("resume_text", null)
    .limit(5);

  if (fetchError) {
    console.error("Failed to fetch candidates:", fetchError);
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }

  if (!candidates || candidates.length === 0) {
    return NextResponse.json({ processed: 0, succeeded: 0, failed: 0 });
  }

  let succeeded = 0;
  let failed = 0;

  for (const candidate of candidates) {
    try {
      // Download the resume file
      const res = await fetch(candidate.resume_url);
      if (!res.ok) {
        throw new Error(`Failed to download resume: ${res.status}`);
      }

      const buffer = Buffer.from(await res.arrayBuffer());
      const filename = candidate.resume_url.split("/").pop() || "resume.pdf";

      // Extract text
      const text = await extractResumeText(buffer, filename);

      if (!text || text.length < 20) {
        // Mark as attempted but failed — won't retry
        await supabase
          .from("candidates")
          .update({ resume_text: "" })
          .eq("id", candidate.id);
        failed++;
        console.log(`Candidate ${candidate.id}: extraction failed (text too short)`);
        continue;
      }

      // Save extracted text
      await supabase
        .from("candidates")
        .update({ resume_text: text })
        .eq("id", candidate.id);

      // Parse with LLM and auto-fill empty fields
      await parseAndFillCandidate(supabase, candidate.id, text);

      succeeded++;
      console.log(`Candidate ${candidate.id}: processed successfully`);
    } catch (err) {
      console.error(`Candidate ${candidate.id}: error`, err);
      // Mark as attempted to prevent infinite retry
      await supabase
        .from("candidates")
        .update({ resume_text: "" })
        .eq("id", candidate.id);
      failed++;
    }
  }

  return NextResponse.json({
    processed: candidates.length,
    succeeded,
    failed,
  });
}

async function parseAndFillCandidate(
  supabase: ReturnType<typeof createAdminClient>,
  candidateId: string,
  text: string
) {
  const baseURL = process.env.LLM_BASE_URL;
  const apiKey = process.env.LLM_API_KEY;
  if (!baseURL || !apiKey) return;

  try {
    const lm = new OpenAI({ baseURL, apiKey });
    const truncatedText = text.slice(0, 15000);

    const response = await lm.chat.completions.create({
      model: process.env.LLM_MODEL || "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: PARSE_PROMPT },
        { role: "user", content: truncatedText },
      ],
      temperature: 0,
      max_tokens: 1000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return;

    const jsonStr = extractJson(content);
    const parsed: ParsedResume = JSON.parse(jsonStr);

    // Read current candidate data
    const { data: current } = await supabase
      .from("candidates")
      .select("full_name, phone, dob, city_of_residence, country_of_residence, years_experience, highest_qualification, tech_stack, languages_known, linkedin_url, github_id")
      .eq("id", candidateId)
      .single();

    if (!current) return;

    // Auto-fill only NULL fields
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const updates: Record<string, any> = {};

    const fillString = (field: string, value: string | null | undefined) => {
      if (!current[field as keyof typeof current] && value) {
        updates[field] = value;
      }
    };

    fillString("full_name", parsed.full_name);
    fillString("phone", parsed.phone);
    fillString("dob", parsed.dob);
    fillString("city_of_residence", parsed.city_of_residence);
    fillString("country_of_residence", parsed.country_of_residence);
    fillString("highest_qualification", parsed.highest_qualification);
    fillString("tech_stack", parsed.tech_stack);
    fillString("languages_known", parsed.languages_known);
    fillString("linkedin_url", parsed.linkedin_url);
    fillString("github_id", parsed.github_id);

    if (!current.years_experience && parsed.years_experience != null) {
      updates.years_experience = parsed.years_experience;
    }
    /* eslint-enable @typescript-eslint/no-explicit-any */

    if (Object.keys(updates).length > 0) {
      await supabase
        .from("candidates")
        .update(updates)
        .eq("id", candidateId);
    }
  } catch (err) {
    console.error(`LLM parse failed for candidate ${candidateId}:`, err);
    // Non-fatal — text was already saved
  }
}
