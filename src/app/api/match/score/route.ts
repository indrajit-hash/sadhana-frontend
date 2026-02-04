import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity-log";
import { extractJson } from "@/lib/llm-utils";
import type { MatchWeights } from "@/lib/ai-match-types";

const DEFAULT_WEIGHTS: MatchWeights = {
  tech: 40,
  experience: 25,
  location: 15,
  skills: 20,
};

const SYSTEM_PROMPT = `You are a technical recruiter evaluating candidate-job fit.
Score the candidate against this job requisition.

Respond with ONLY this JSON:
{
  "tech_score": <0-100>,
  "experience_score": <0-100>,
  "location_score": <0-100>,
  "skills_score": <0-100>,
  "reasoning": "2-3 sentence summary of the overall fit",
  "strengths": ["strength 1", "strength 2"],
  "gaps": ["gap 1", "gap 2"]
}

Scoring rules:
- tech_score: Percentage overlap of candidate's tech stack with mandatory + optional technologies. Missing mandatory tech = heavy penalty. Optional tech = bonus.
- experience_score: How well years of experience and work history match requirements. Exact match or above = 90-100. Within 2 years = 70-89. Large gap = below 50.
- location_score: 100 if candidate is in a preferred city/country or willing to relocate. 50 if remote is possible. 0 if location mismatch with no relocation willingness.
- skills_score: Match on mandatory skills, soft skills from JD, and relevant industry experience.
- Keep strengths and gaps to max 5 items each. Be specific and actionable.

Respond with ONLY the JSON object. No markdown, no code fences, no explanation.`;

function truncate(text: string | null, maxLen: number): string {
  if (!text) return "N/A";
  return text.length > maxLen ? text.slice(0, maxLen) + "..." : text;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { candidateId, jobRequisitionId, organizationId, scoredBy } = body;

    if (!candidateId || !jobRequisitionId || !organizationId) {
      return NextResponse.json(
        { error: "Missing required fields: candidateId, jobRequisitionId, organizationId" },
        { status: 400 }
      );
    }

    const baseURL = process.env.LLM_BASE_URL;
    const apiKey = process.env.LLM_API_KEY;
    if (!baseURL || !apiKey) {
      return NextResponse.json(
        { error: "AI matching not configured. Set LLM_BASE_URL and LLM_API_KEY." },
        { status: 500 }
      );
    }

    const supabase = await createClient();

    // Fetch data in parallel
    const [candidateRes, techRes, jrRes] = await Promise.all([
      supabase
        .from("candidates")
        .select(
          "id, full_name, tech_stack, years_experience, city_of_residence, country_of_residence, resume_text, about_self, previous_work_exp, preferred_cities, ready_to_relocate"
        )
        .eq("id", candidateId)
        .single(),
      supabase
        .from("candidate_technologies")
        .select("name, category, proficiency, years_exp")
        .eq("candidate_id", candidateId),
      supabase
        .from("job_requisitions")
        .select(
          "id, jr_number, position_name_text, mandatory_technologies, optional_technologies, mandatory_skills, jd_details, min_years_exp, preferred_cities, preferred_countries, engagement_type, hiring_industry_type, match_weights"
        )
        .eq("id", jobRequisitionId)
        .single(),
    ]);

    if (candidateRes.error || !candidateRes.data) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }
    if (jrRes.error || !jrRes.data) {
      return NextResponse.json({ error: "Job requisition not found" }, { status: 404 });
    }

    const candidate = candidateRes.data;
    const technologies = techRes.data || [];
    const jr = jrRes.data;

    // Format candidate technologies
    const techList = technologies
      .map((t) => {
        let entry = t.name;
        if (t.proficiency) entry += ` (${t.proficiency})`;
        if (t.years_exp) entry += ` ${t.years_exp}yr`;
        return entry;
      })
      .join(", ");

    // Build user prompt
    const userPrompt = `=== JOB REQUISITION ===
Position: ${jr.position_name_text || "N/A"}
Mandatory Tech: ${jr.mandatory_technologies || "N/A"}
Optional Tech: ${jr.optional_technologies || "N/A"}
Required Skills: ${jr.mandatory_skills || "N/A"}
Min Experience: ${jr.min_years_exp ?? "N/A"} years
Preferred Locations: ${[jr.preferred_cities, jr.preferred_countries].filter(Boolean).join(", ") || "N/A"}
Engagement: ${jr.engagement_type || "N/A"}
Industry: ${jr.hiring_industry_type || "N/A"}
JD: ${truncate(jr.jd_details, 3000)}

=== CANDIDATE ===
Name: ${candidate.full_name || "N/A"}
Tech Stack: ${candidate.tech_stack || "N/A"}
Technologies (detailed): ${techList || "N/A"}
Years Experience: ${candidate.years_experience ?? "N/A"}
Location: ${[candidate.city_of_residence, candidate.country_of_residence].filter(Boolean).join(", ") || "N/A"}
Willing to Relocate: ${candidate.ready_to_relocate === true ? "Yes" : candidate.ready_to_relocate === false ? "No" : "Unknown"}
Preferred Cities: ${candidate.preferred_cities || "N/A"}
Work History: ${truncate(candidate.previous_work_exp, 2000)}
Resume Summary: ${truncate(candidate.resume_text, 3000)}
About: ${truncate(candidate.about_self, 500)}`;

    // Call LLM
    const lm = new OpenAI({ baseURL, apiKey });
    const model = process.env.LLM_MATCH_MODEL || "anthropic/claude-sonnet-4";

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    let scores: {
      tech_score: number;
      experience_score: number;
      location_score: number;
      skills_score: number;
      reasoning: string;
      strengths: string[];
      gaps: string[];
    };

    try {
      const response = await lm.chat.completions.create(
        {
          model,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: userPrompt },
          ],
          temperature: 0,
          max_tokens: 800,
        },
        { signal: controller.signal }
      );

      clearTimeout(timeout);

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return NextResponse.json(
          { error: "LLM returned empty response" },
          { status: 502 }
        );
      }

      const jsonStr = extractJson(content);
      const parsed = JSON.parse(jsonStr);

      // Validate and clamp scores
      const clamp = (v: unknown) =>
        typeof v === "number" ? Math.max(0, Math.min(100, Math.round(v))) : null;

      scores = {
        tech_score: clamp(parsed.tech_score) ?? 0,
        experience_score: clamp(parsed.experience_score) ?? 0,
        location_score: clamp(parsed.location_score) ?? 0,
        skills_score: clamp(parsed.skills_score) ?? 0,
        reasoning:
          typeof parsed.reasoning === "string" ? parsed.reasoning : null,
        strengths: Array.isArray(parsed.strengths)
          ? parsed.strengths.filter((s: unknown) => typeof s === "string").slice(0, 5)
          : [],
        gaps: Array.isArray(parsed.gaps)
          ? parsed.gaps.filter((s: unknown) => typeof s === "string").slice(0, 5)
          : [],
      };
    } catch (llmErr) {
      clearTimeout(timeout);
      console.error("LLM scoring failed:", llmErr);
      return NextResponse.json(
        { error: "Scoring failed, please retry" },
        { status: 502 }
      );
    }

    // Compute weighted overall score
    const weights: MatchWeights = jr.match_weights || DEFAULT_WEIGHTS;
    const totalWeight =
      weights.tech + weights.experience + weights.location + weights.skills;
    const overall =
      totalWeight > 0
        ? Math.round(
            (scores.tech_score * weights.tech +
              scores.experience_score * weights.experience +
              scores.location_score * weights.location +
              scores.skills_score * weights.skills) /
              totalWeight
          )
        : 0;

    // Upsert into ai_match_results
    const { data: matchResult, error: upsertError } = await supabase
      .from("ai_match_results")
      .upsert(
        {
          organization_id: organizationId,
          candidate_id: candidateId,
          job_requisition_id: jobRequisitionId,
          overall_score: overall,
          tech_score: scores.tech_score,
          experience_score: scores.experience_score,
          location_score: scores.location_score,
          skills_score: scores.skills_score,
          reasoning: scores.reasoning,
          strengths: scores.strengths,
          gaps: scores.gaps,
          model_used: model,
          scored_at: new Date().toISOString(),
          scored_by: scoredBy || null,
        },
        { onConflict: "candidate_id,job_requisition_id" }
      )
      .select()
      .single();

    if (upsertError) {
      console.error("Failed to save match result:", upsertError);
      return NextResponse.json(
        { error: "Failed to save match result" },
        { status: 500 }
      );
    }

    // Log activity
    await logActivity("candidate", candidateId, "ai_matched", {
      organizationId,
      actorId: scoredBy,
      newValue: `${overall}% match for ${jr.jr_number || jr.position_name_text || "JR"}`,
    });

    return NextResponse.json({
      success: true,
      match: matchResult,
    });
  } catch (err: unknown) {
    console.error("Match score error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal error" },
      { status: 500 }
    );
  }
}
