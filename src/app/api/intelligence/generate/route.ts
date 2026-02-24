import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import OpenAI from "openai";
import { extractJson } from "@/lib/llm-utils";

export const maxDuration = 30;

const INSIGHT_PROMPT = `You are a career intelligence advisor with access to real-time market data from multiple sources (job postings, salary surveys, tech trends, hiring velocity). Given a candidate's profile and current market data, generate 3-5 personalized career insight cards.

Each insight should be actionable and reference specific numbers from the market data.

Respond with ONLY this JSON array:
[
  {
    "type": "demand_trend" | "skill_gap" | "salary_benchmark" | "hiring_velocity" | "remote_opportunity" | "profile_tip" | "tech_trend" | "market_comparison",
    "title": "Short headline (max 80 chars)",
    "body": "2-3 sentence insight with specific data points from the market data",
    "cta_label": "Action text (max 20 chars)" | null,
    "cta_url": "/portal/profile" | "/portal/jobs" | null,
    "relevance": 0.0-1.0
  }
]

Rules:
- ALWAYS use specific numbers from the market data (e.g. "47 new React openings", "median salary ₹12.5 LPA", "TypeScript downloads grew 23%")
- Compare candidate to market benchmarks (e.g. "your 4 years experience puts you at the 65th percentile for React developers in India")
- Reference salary data when the candidate has CTC info (compare expected vs market median)
- Highlight skill gaps between candidate's tech stack and trending technologies
- If candidate is missing key profile fields (resume, LinkedIn, tech_stack), include a profile_tip
- Prioritize insights from India/regional data when available for Indian candidates
- Max 5 insights, minimum 3. Only include highly relevant ones.
- cta_url should be /portal/profile or /portal/jobs only.

Respond with ONLY the JSON array. No markdown, no explanation.`;

export async function POST() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: candidate } = await supabase
    .from("candidates")
    .select(
      "id, full_name, tech_stack, years_experience, city_of_residence, country_of_residence, highest_qualification, current_ctc_lpa, expected_ctc_lpa, resume_url, linkedin_url, about_self, preferred_cities, ready_to_relocate"
    )
    .eq("user_id", user.id)
    .single();

  if (!candidate) {
    return NextResponse.json({ error: "No candidate record" }, { status: 404 });
  }

  // Check for fresh cached insights
  const { data: cached } = await supabase
    .from("candidate_insights")
    .select("*")
    .eq("candidate_id", candidate.id)
    .gt("expires_at", new Date().toISOString())
    .is("dismissed_at", null)
    .order("relevance_score", { ascending: false });

  if (cached && cached.length > 0) {
    return NextResponse.json({ insights: cached, cached: true });
  }

  // Fetch ALL market intelligence (from all sources)
  const { data: marketData } = await supabase
    .from("market_intelligence")
    .select("category, data, region, role_category, source")
    .gt("expires_at", new Date().toISOString())
    .order("collected_at", { ascending: false })
    .limit(50);

  if (!marketData || marketData.length === 0) {
    return NextResponse.json({
      insights: [],
      cached: false,
      message: "No market data yet. Run scrapers first.",
    });
  }

  const baseURL = process.env.LLM_BASE_URL;
  const apiKey = process.env.LLM_API_KEY;
  if (!baseURL || !apiKey) {
    return NextResponse.json({ error: "LLM not configured" }, { status: 500 });
  }

  const candidateProfile = `Name: ${candidate.full_name || "Unknown"}
Tech Stack: ${candidate.tech_stack || "Not specified"}
Experience: ${candidate.years_experience ?? "Not specified"} years
Location: ${[candidate.city_of_residence, candidate.country_of_residence].filter(Boolean).join(", ") || "Not specified"}
Qualification: ${candidate.highest_qualification || "Not specified"}
Current CTC: ${candidate.current_ctc_lpa ? candidate.current_ctc_lpa + " LPA (INR)" : "Not specified"}
Expected CTC: ${candidate.expected_ctc_lpa ? candidate.expected_ctc_lpa + " LPA (INR)" : "Not specified"}
Has Resume: ${candidate.resume_url ? "Yes" : "No"}
Has LinkedIn: ${candidate.linkedin_url ? "Yes" : "No"}
Preferred Cities: ${candidate.preferred_cities || "Not specified"}
Open to Relocate: ${candidate.ready_to_relocate ? "Yes" : "No"}
About: ${candidate.about_self || "Not provided"}`;

  // Group market data by source for clarity
  const marketSummary = marketData
    .map(
      (m) =>
        `[${m.category}] (source: ${m.source}, region: ${m.region || "global"}): ${JSON.stringify(m.data)}`
    )
    .join("\n\n");

  const userPrompt = `=== CANDIDATE PROFILE ===\n${candidateProfile}\n\n=== MARKET DATA FROM MULTIPLE SOURCES ===\n${marketSummary}`;

  const lm = new OpenAI({ baseURL, apiKey });
  const model = process.env.LLM_MODEL || "google/gemini-2.5-flash";

  try {
    const response = await lm.chat.completions.create({
      model,
      messages: [
        { role: "system", content: INSIGHT_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.3,
      max_tokens: 1500,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json({ insights: [], error: "Empty LLM response" });
    }

    // Parse array from LLM response
    const arrayStart = content.indexOf("[");
    const arrayEnd = content.lastIndexOf("]");
    let parsed: unknown[];
    try {
      parsed = JSON.parse(
        arrayStart !== -1 && arrayEnd > arrayStart
          ? content.slice(arrayStart, arrayEnd + 1)
          : extractJson(content)
      );
    } catch {
      console.error(
        "Failed to parse insight JSON:",
        content.slice(0, 200)
      );
      return NextResponse.json({ insights: [], error: "Invalid LLM output" });
    }

    if (!Array.isArray(parsed)) {
      return NextResponse.json({
        insights: [],
        error: "LLM returned non-array",
      });
    }

    // Delete old insights
    await supabase
      .from("candidate_insights")
      .delete()
      .eq("candidate_id", candidate.id);

    // Insert new
    const insightRows = (parsed as Record<string, unknown>[])
      .slice(0, 5)
      .map((insight, i) => ({
        candidate_id: candidate.id,
        insight_type:
          typeof insight.type === "string" ? insight.type : "profile_tip",
        title: String(insight.title || "").slice(0, 200),
        body: String(insight.body || "").slice(0, 1000),
        cta_label: insight.cta_label
          ? String(insight.cta_label).slice(0, 50)
          : null,
        cta_url: insight.cta_url ? String(insight.cta_url) : null,
        relevance_score:
          typeof insight.relevance === "number"
            ? insight.relevance
            : 1 - i * 0.1,
        generated_at: new Date().toISOString(),
        expires_at: new Date(
          Date.now() + 24 * 60 * 60 * 1000
        ).toISOString(),
      }));

    const { data: inserted, error: insertError } = await supabase
      .from("candidate_insights")
      .insert(insightRows)
      .select();

    if (insertError) {
      console.error("Insight cache failed:", insertError);
      return NextResponse.json({ insights: insightRows, cached: false });
    }

    return NextResponse.json({ insights: inserted, cached: false });
  } catch (err) {
    console.error("Insight generation failed:", err);
    return NextResponse.json(
      { error: "Failed to generate insights" },
      { status: 500 }
    );
  }
}
