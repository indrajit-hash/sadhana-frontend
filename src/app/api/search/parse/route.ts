import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import type { ParsedSearch } from "@/lib/search-types";

const SYSTEM_PROMPT = `You are a search query parser for a recruitment database. Parse the user's natural language query into a JSON object.

Output format (respond ONLY with this JSON, nothing else):
{
  "filters": {
    "tech_stack": ["React"],
    "city": ["Bangalore"],
    "years_experience_gte": 5
  },
  "freetext_terms": ["React", "frontend"],
  "explanation": "React developers in Bangalore with 5+ years experience"
}

Available filter fields:
- tech_stack: string[] — technologies (React, Node.js, Python, AWS, etc.)
- city: string[] — city names (Bangalore, Mumbai, Delhi, Hyderabad, etc.)
- country: string[] — country names (India, USA, UK, etc.)
- years_experience_gte / years_experience_lte: number
- current_ctc_lpa_gte / current_ctc_lpa_lte: number (salary in Lakhs Per Annum)
- expected_ctc_lpa_lte: number
- notice_period_days_lte: number (days: 0, 15, 30, 60, 90)
- source_name: string[] (Naukri, LinkedIn, Referral, Indeed)

Rules:
- Only include filters the user mentioned. Omit unused fields entirely.
- Normalize cities: Bengaluru→Bangalore, Bombay→Mumbai, NCR→Delhi
- Experience: "5+ years"→years_experience_gte:5, "senior"→years_experience_gte:8
- For vague terms ("good at APIs", "strong backend"), add related keywords to freetext_terms
- freetext_terms should include 3-8 keywords for broad text search
- explanation is a short human-readable summary

Respond with ONLY the JSON object. No markdown, no code fences, no explanation.`;

// Simple LRU cache: Map preserves insertion order
const cache = new Map<string, { result: ParsedSearch; timestamp: number }>();
const CACHE_MAX = 200;
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

function getCached(key: string): ParsedSearch | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  // Move to end (most recently used)
  cache.delete(key);
  cache.set(key, entry);
  return entry.result;
}

function setCache(key: string, result: ParsedSearch) {
  // Evict oldest if at capacity
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { result, timestamp: Date.now() });
}

function fallback(query: string): ParsedSearch {
  return {
    filters: {},
    freetext_terms: query.split(/\s+/).filter((w) => w.length > 1),
    explanation: query,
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
    const { query } = await request.json();

    if (!query || typeof query !== "string" || query.length < 3) {
      return NextResponse.json(
        { error: "Query must be at least 3 characters" },
        { status: 400 }
      );
    }

    const cacheKey = query.toLowerCase().trim();
    const cached = getCached(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    const baseURL = process.env.LLM_BASE_URL;
    const apiKey = process.env.LLM_API_KEY;
    if (!baseURL || !apiKey) {
      return NextResponse.json(fallback(query));
    }

    const lm = new OpenAI({
      baseURL,
      apiKey,
    });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await lm.chat.completions.create(
        {
          model: process.env.LLM_MODEL || "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: query },
          ],
          temperature: 0,
          max_tokens: 500,
        },
        { signal: controller.signal }
      );

      clearTimeout(timeout);

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return NextResponse.json(fallback(query));
      }

      const jsonStr = extractJson(content);
      const parsed: ParsedSearch = JSON.parse(jsonStr);

      // Validate basic structure
      if (!parsed.filters || !parsed.freetext_terms || !parsed.explanation) {
        return NextResponse.json(fallback(query));
      }

      setCache(cacheKey, parsed);
      return NextResponse.json(parsed);
    } catch (err) {
      clearTimeout(timeout);
      console.error("LLM request failed:", err);
      return NextResponse.json(fallback(query));
    }
  } catch (err) {
    console.error("Search parse error:", err);
    return NextResponse.json(
      { error: "Failed to parse search query" },
      { status: 500 }
    );
  }
}
