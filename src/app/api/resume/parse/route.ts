import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import type { ParsedResume } from "@/lib/resume-parse-types";

const SYSTEM_PROMPT = `You are a resume parser. Extract structured information from the resume text below.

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
- phone: Include country code if present. Indian format: +91 followed by 10 digits
- city_of_residence: Current city. Normalize: Bengaluru→Bangalore, Bombay→Mumbai
- country_of_residence: Current country
- linkedin_url: Full LinkedIn URL if found
- github_id: Just the username, not the full URL
- dob: Date of birth in YYYY-MM-DD format. Return null if only age is mentioned.
- languages_known: Comma-separated list of languages
- highest_qualification: Highest degree (e.g., "B.Tech Computer Science", "MBA Finance")
- educational_qualification: Fuller education details if available
- tech_stack: Comma-separated list of technologies, frameworks, tools, languages
- years_experience: Total years of professional experience as a number. Calculate from work history if explicit years not mentioned.

Respond with ONLY the JSON object. No markdown, no code fences, no explanation.`;

function emptyResult(): ParsedResume {
  return {
    full_name: null,
    email: null,
    phone: null,
    city_of_residence: null,
    country_of_residence: null,
    linkedin_url: null,
    github_id: null,
    dob: null,
    languages_known: null,
    highest_qualification: null,
    educational_qualification: null,
    tech_stack: null,
    years_experience: null,
  };
}

function extractJson(raw: string): string {
  // Strip <think>...</think> tags (DeepSeek R1 models)
  let s = raw.replace(/<think>[\s\S]*?<\/think>/g, "").trim();

  // Extract from markdown code fences
  const fenceMatch = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) {
    s = fenceMatch[1].trim();
  }

  // Find first { and last } to extract JSON object
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start !== -1 && end > start) {
    s = s.slice(start, end + 1);
  }

  return s;
}

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();

    if (!text || typeof text !== "string" || text.length < 50) {
      return NextResponse.json(
        { error: "Resume text must be at least 50 characters" },
        { status: 400 }
      );
    }

    const baseURL = process.env.LLM_BASE_URL;
    const apiKey = process.env.LLM_API_KEY;
    if (!baseURL || !apiKey) {
      console.warn("LLM not configured, returning empty result");
      return NextResponse.json(emptyResult());
    }

    const lm = new OpenAI({
      baseURL,
      apiKey,
    });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000); // 45s timeout for longer resumes

    try {
      // Truncate very long resumes to avoid token limits
      const truncatedText = text.slice(0, 15000);

      const response = await lm.chat.completions.create(
        {
          model: process.env.LLM_MODEL || "google/gemma-3-27b-it",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: truncatedText },
          ],
          temperature: 0,
          max_tokens: 1000,
        },
        { signal: controller.signal }
      );

      clearTimeout(timeout);

      const content = response.choices[0]?.message?.content;
      if (!content) {
        console.warn("LLM returned empty content");
        return NextResponse.json(emptyResult());
      }

      const jsonStr = extractJson(content);
      const parsed: ParsedResume = JSON.parse(jsonStr);

      // Validate and sanitize the response
      const result: ParsedResume = {
        full_name: typeof parsed.full_name === "string" ? parsed.full_name : null,
        email: typeof parsed.email === "string" ? parsed.email : null,
        phone: typeof parsed.phone === "string" ? parsed.phone : null,
        city_of_residence: typeof parsed.city_of_residence === "string" ? parsed.city_of_residence : null,
        country_of_residence: typeof parsed.country_of_residence === "string" ? parsed.country_of_residence : null,
        linkedin_url: typeof parsed.linkedin_url === "string" ? parsed.linkedin_url : null,
        github_id: typeof parsed.github_id === "string" ? parsed.github_id : null,
        dob: typeof parsed.dob === "string" ? parsed.dob : null,
        languages_known: typeof parsed.languages_known === "string" ? parsed.languages_known : null,
        highest_qualification: typeof parsed.highest_qualification === "string" ? parsed.highest_qualification : null,
        educational_qualification: typeof parsed.educational_qualification === "string" ? parsed.educational_qualification : null,
        tech_stack: typeof parsed.tech_stack === "string" ? parsed.tech_stack : null,
        years_experience: typeof parsed.years_experience === "number" ? parsed.years_experience : null,
      };

      return NextResponse.json(result);
    } catch (err) {
      clearTimeout(timeout);
      console.error("LLM request failed:", err);
      return NextResponse.json(emptyResult());
    }
  } catch (err) {
    console.error("Resume parse error:", err);
    return NextResponse.json(
      { error: "Failed to parse resume" },
      { status: 500 }
    );
  }
}
