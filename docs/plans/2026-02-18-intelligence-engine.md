# Intelligence Engine Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a market intelligence pipeline with 4 dedicated data scrapers (Adzuna API, AmbitionBox, GitHub/npm, historical self-tracking) that feed personalized career insight cards on the candidate dashboard.

**Architecture:** Multiple cron-powered scrapers collect market data from diverse sources into a `market_intelligence` table. Each scraper is an independent API route on its own cron schedule. On dashboard load, fresh market data + candidate profile are sent to an LLM that generates 3-5 personalized insight cards, cached in `candidate_insights`. Dashboard replaces the "Coming in Phase 2" placeholder with real insight cards.

**Tech Stack:** Next.js 16, Supabase (Postgres + RLS), Adzuna API (free tier), Cheerio (HTML parsing), GitHub API, npm registry API, OpenAI-compatible LLM via OpenRouter, Vercel Cron

**Data Sources:**
| Source | Data | Schedule | Auth |
|--------|------|----------|------|
| Adzuna API | Salary histograms, job trends, top companies (India + GB + US) | Daily 7 AM UTC | API key (free, 500 req/day) |
| AmbitionBox | India salary benchmarks by role/experience/company | Weekly (Sun 8 AM UTC) | None (public HTML scraping) |
| GitHub + npm | Tech popularity: trending repos, npm download trends | Daily 8 AM UTC | None (public APIs) |
| Self-tracking | Historical tag frequency + job count from our own external_jobs | Daily 6:30 AM UTC | Internal (CRON_SECRET) |
| Internal aggregation | Skill gaps from ai_match_results, JR demand signals | Daily 6:30 AM UTC | Internal (CRON_SECRET) |

---

### Task 1: Database Migration — market_intelligence + candidate_insights tables

**Files:**
- Create: `supabase/migrations/20260218_intelligence_tables.sql`

**Step 1: Write the migration**

```sql
-- ═══════════════════════════════════════════
-- Market Intelligence — aggregated data from multiple scrapers
-- ═══════════════════════════════════════════
CREATE TABLE market_intelligence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN (
    'tech_demand',        -- tech tag frequency from jobs + JRs
    'salary_range',       -- salary benchmarks by role/region
    'hiring_velocity',    -- top hiring companies, job growth
    'remote_index',       -- % remote roles
    'skill_gap',          -- common gaps from AI match results
    'market_pulse',       -- overall market summary stats
    'tech_trend',         -- GitHub/npm tech popularity signals
    'salary_benchmark'    -- detailed salary data from AmbitionBox/Adzuna
  )),
  data JSONB NOT NULL,
  region TEXT,              -- 'india', 'us', 'gb', 'global', city name, or NULL
  role_category TEXT,       -- 'react', 'python', 'devops', etc.
  source TEXT NOT NULL,     -- 'adzuna', 'ambitionbox', 'github', 'npm', 'external_jobs', 'internal_jrs', 'match_results'
  collected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ
);

CREATE INDEX idx_mi_category ON market_intelligence(category, collected_at DESC);
CREATE INDEX idx_mi_role ON market_intelligence(role_category, category);
CREATE INDEX idx_mi_source ON market_intelligence(source, collected_at DESC);
CREATE INDEX idx_mi_region ON market_intelligence(region, category);
CREATE INDEX idx_mi_expires ON market_intelligence(expires_at) WHERE expires_at IS NOT NULL;

ALTER TABLE market_intelligence ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read market intelligence"
  ON market_intelligence FOR SELECT USING (true);

-- ═══════════════════════════════════════════
-- Candidate Insights — personalized cards per candidate
-- ═══════════════════════════════════════════
CREATE TABLE candidate_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  insight_type TEXT NOT NULL CHECK (insight_type IN (
    'demand_trend', 'skill_gap', 'salary_benchmark',
    'hiring_velocity', 'remote_opportunity', 'profile_tip',
    'tech_trend', 'market_comparison'
  )),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  cta_label TEXT,
  cta_url TEXT,
  relevance_score FLOAT,
  data_refs JSONB,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours'),
  seen_at TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ
);

CREATE INDEX idx_ci_candidate ON candidate_insights(candidate_id, generated_at DESC);
CREATE INDEX idx_ci_expires ON candidate_insights(expires_at);

ALTER TABLE candidate_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidates can view own insights"
  ON candidate_insights FOR SELECT
  USING (
    candidate_id IN (
      SELECT id FROM candidates WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Org members can view candidate insights"
  ON candidate_insights FOR SELECT
  USING (
    candidate_id IN (
      SELECT c.id FROM candidates c
      JOIN profiles p ON p.organization_id = c.organization_id
      WHERE p.id = auth.uid()
    )
  );
```

**Step 2: Apply via Supabase MCP** (`execute_sql`, project `uswxeoeodqyplxtchghh`)

**Step 3: Commit**

```bash
git add supabase/migrations/20260218_intelligence_tables.sql
git commit -m "feat: add market_intelligence + candidate_insights tables"
```

---

### Task 2: Adzuna API Scraper

**Files:**
- Create: `src/app/api/intelligence/scrape-adzuna/route.ts`

**Context:** Adzuna provides a free API (500 req/day) with aggregated job market data. We query 3 countries (India, US, GB) for salary histograms, job category trends, and top hiring companies. The candidate needs to sign up at https://developer.adzuna.com/ and add `ADZUNA_APP_ID` and `ADZUNA_APP_KEY` to Vercel env vars.

**Env vars needed:**
- `ADZUNA_APP_ID` — from Adzuna developer portal
- `ADZUNA_APP_KEY` — from Adzuna developer portal

**Step 1: Create the scraper**

```typescript
// src/app/api/intelligence/scrape-adzuna/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 120;

const COUNTRIES = [
  { code: "in", name: "india", label: "India" },
  { code: "gb", name: "uk", label: "UK" },
  { code: "us", name: "us", label: "US" },
];

// Top tech categories to query salary data for
const TECH_ROLES = [
  "software developer",
  "data scientist",
  "devops engineer",
  "frontend developer",
  "backend developer",
  "full stack developer",
  "machine learning engineer",
  "product manager",
  "ux designer",
  "cloud engineer",
  "mobile developer",
  "cybersecurity analyst",
  "qa engineer",
];

async function adzunaFetch(path: string): Promise<unknown | null> {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  if (!appId || !appKey) return null;

  const url = `https://api.adzuna.com/v1/api${path}&app_id=${appId}&app_key=${appKey}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) {
      console.warn(`Adzuna ${path}: ${res.status}`);
      return null;
    }
    return await res.json();
  } catch (err) {
    console.warn(`Adzuna fetch failed: ${path}`, err);
    return null;
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!process.env.ADZUNA_APP_ID || !process.env.ADZUNA_APP_KEY) {
    return NextResponse.json({ error: "ADZUNA_APP_ID and ADZUNA_APP_KEY not configured" }, { status: 500 });
  }

  const supabase = createAdminClient();
  const now = new Date().toISOString();
  const expires = new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString();
  const rows: Array<Record<string, unknown>> = [];

  for (const country of COUNTRIES) {
    // 1. Salary histograms for tech roles
    for (const role of TECH_ROLES) {
      const data = await adzunaFetch(
        `/jobs/${country.code}/histogram?what=${encodeURIComponent(role)}&location0=${country.label}`
      ) as { histogram?: Record<string, number> } | null;

      if (data?.histogram && Object.keys(data.histogram).length > 0) {
        const buckets = Object.entries(data.histogram)
          .map(([salary, count]) => ({ salary: Number(salary), count }))
          .sort((a, b) => a.salary - b.salary);

        const totalCount = buckets.reduce((sum, b) => sum + b.count, 0);
        let cumulative = 0;
        let p25 = 0, median = 0, p75 = 0;
        for (const b of buckets) {
          cumulative += b.count;
          if (!p25 && cumulative >= totalCount * 0.25) p25 = b.salary;
          if (!median && cumulative >= totalCount * 0.5) median = b.salary;
          if (!p75 && cumulative >= totalCount * 0.75) p75 = b.salary;
        }

        rows.push({
          category: "salary_benchmark",
          data: { role, buckets, p25, median, p75, total_listings: totalCount, country: country.name },
          region: country.name,
          role_category: role.split(" ")[0].toLowerCase(),
          source: "adzuna",
          collected_at: now,
          expires_at: expires,
        });
      }
      await sleep(200); // Rate limit
    }

    // 2. Top hiring companies
    const topCompanies = await adzunaFetch(
      `/jobs/${country.code}/top_companies?what=software+developer&limit=20`
    ) as { leaderboard?: Array<{ canonical_name: string; count: number }> } | null;

    if (topCompanies?.leaderboard) {
      rows.push({
        category: "hiring_velocity",
        data: {
          companies: topCompanies.leaderboard.map((c) => ({
            company: c.canonical_name,
            count: c.count,
          })),
          country: country.name,
        },
        region: country.name,
        source: "adzuna",
        collected_at: now,
        expires_at: expires,
      });
    }
    await sleep(200);

    // 3. Job count history (last 12 months)
    const history = await adzunaFetch(
      `/jobs/${country.code}/history?what=software+developer&months=12`
    ) as { month?: Record<string, number> } | null;

    if (history?.month) {
      const months = Object.entries(history.month)
        .map(([month, count]) => ({ month, count }))
        .sort((a, b) => a.month.localeCompare(b.month));

      rows.push({
        category: "hiring_velocity",
        data: { history: months, country: country.name, role: "software developer" },
        region: country.name,
        role_category: "software",
        source: "adzuna",
        collected_at: now,
        expires_at: expires,
      });
    }
    await sleep(200);
  }

  // Insert rows
  if (rows.length > 0) {
    // Clean old Adzuna data
    await supabase
      .from("market_intelligence")
      .delete()
      .eq("source", "adzuna");

    const { error } = await supabase
      .from("market_intelligence")
      .insert(rows);

    if (error) {
      console.error("Adzuna insert failed:", error);
      return NextResponse.json({ error: "Insert failed" }, { status: 500 });
    }
  }

  console.log(`Adzuna scrape complete: ${rows.length} rows`);
  return NextResponse.json({ success: true, rows: rows.length });
}
```

**Step 2: Commit**

```bash
git add src/app/api/intelligence/scrape-adzuna/route.ts
git commit -m "feat: add Adzuna API scraper for salary benchmarks + hiring trends"
```

---

### Task 3: AmbitionBox Salary Scraper

**Files:**
- Create: `src/app/api/intelligence/scrape-ambitionbox/route.ts`

**Context:** AmbitionBox has public salary pages showing compensation data by role, experience, and company for the Indian market. We scrape the public HTML (no API needed). Pages follow the pattern `https://www.ambitionbox.com/salaries/{role}-salary`. Uses Cheerio for HTML parsing.

**Dependencies:** `npm install cheerio` (lightweight HTML parser, no browser needed)

**Step 1: Install cheerio**

```bash
cd /Users/avi/avi\ code\ work/airful\ projects/Sadhana/sadhana-frontend && npm install cheerio
```

**Step 2: Create the scraper**

```typescript
// src/app/api/intelligence/scrape-ambitionbox/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import * as cheerio from "cheerio";

export const maxDuration = 120;

// Top tech roles to scrape salary data for
const ROLES = [
  { slug: "software-engineer", label: "Software Engineer" },
  { slug: "software-developer", label: "Software Developer" },
  { slug: "senior-software-engineer", label: "Senior Software Engineer" },
  { slug: "frontend-developer", label: "Frontend Developer" },
  { slug: "backend-developer", label: "Backend Developer" },
  { slug: "full-stack-developer", label: "Full Stack Developer" },
  { slug: "data-scientist", label: "Data Scientist" },
  { slug: "data-analyst", label: "Data Analyst" },
  { slug: "data-engineer", label: "Data Engineer" },
  { slug: "devops-engineer", label: "DevOps Engineer" },
  { slug: "cloud-engineer", label: "Cloud Engineer" },
  { slug: "machine-learning-engineer", label: "ML Engineer" },
  { slug: "product-manager", label: "Product Manager" },
  { slug: "ux-designer", label: "UX Designer" },
  { slug: "qa-engineer", label: "QA Engineer" },
  { slug: "mobile-developer", label: "Mobile Developer" },
  { slug: "react-developer", label: "React Developer" },
  { slug: "python-developer", label: "Python Developer" },
  { slug: "java-developer", label: "Java Developer" },
  { slug: "node-js-developer", label: "Node.js Developer" },
];

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

// Parse salary text like "₹5.2 Lakhs" or "₹12L" to number (in LPA)
function parseSalaryLPA(text: string): number | null {
  if (!text) return null;
  const cleaned = text.replace(/[₹,\s]/g, "").toLowerCase();
  const match = cleaned.match(/([\d.]+)\s*(l|lakh|lakhs|lpa)?/i);
  if (!match) return null;
  return parseFloat(match[1]);
}

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const now = new Date().toISOString();
  const expires = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString(); // 8 days (weekly scrape)
  const rows: Array<Record<string, unknown>> = [];
  const errors: string[] = [];

  for (const role of ROLES) {
    try {
      const res = await fetch(`https://www.ambitionbox.com/salaries/${role.slug}-salary`, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml",
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        errors.push(`${role.slug}: HTTP ${res.status}`);
        await sleep(2000);
        continue;
      }

      const html = await res.text();
      const $ = cheerio.load(html);

      // Extract salary data from structured data or page content
      // AmbitionBox uses JSON-LD structured data
      const jsonLd = $('script[type="application/ld+json"]').text();
      let salaryData: { min?: number; median?: number; max?: number; currency?: string } = {};

      if (jsonLd) {
        try {
          const structured = JSON.parse(jsonLd);
          // Look for OccupationAggregationByEmployer or similar schema
          if (structured.estimatedSalary) {
            const s = Array.isArray(structured.estimatedSalary)
              ? structured.estimatedSalary[0]
              : structured.estimatedSalary;
            salaryData = {
              min: s.value?.minValue ?? s.minValue,
              median: s.value?.median ?? s.median,
              max: s.value?.maxValue ?? s.maxValue,
              currency: s.currency || "INR",
            };
          }
        } catch {
          // Fall back to HTML parsing
        }
      }

      // Fallback: parse from page text
      if (!salaryData.median) {
        const salaryText = $(".salary-main, .avg-salary, [class*=salary]").first().text();
        const parsed = parseSalaryLPA(salaryText);
        if (parsed) {
          salaryData.median = parsed;
        }
      }

      // Extract experience-wise breakdown if available
      const experienceBreakdown: Array<{ experience: string; salary_lpa: number }> = [];
      $("[class*=experience-salary], .exp-row, table tr").each((_i, el) => {
        const text = $(el).text();
        const expMatch = text.match(/(\d+[-–]\d+|\d+\+?)\s*(?:years?|yrs?)/i);
        const salMatch = text.match(/₹?\s*([\d.]+)\s*(?:L|Lakh|LPA)/i);
        if (expMatch && salMatch) {
          experienceBreakdown.push({
            experience: expMatch[1] + " years",
            salary_lpa: parseFloat(salMatch[1]),
          });
        }
      });

      // Extract top paying companies if listed
      const topCompanies: Array<{ company: string; salary_lpa: number }> = [];
      $("[class*=company-salary], .company-row").each((_i, el) => {
        const company = $(el).find("[class*=company-name], .name").text().trim();
        const salText = $(el).find("[class*=salary], .amount").text();
        const sal = parseSalaryLPA(salText);
        if (company && sal) {
          topCompanies.push({ company, salary_lpa: sal });
        }
      });

      if (salaryData.median || experienceBreakdown.length > 0) {
        rows.push({
          category: "salary_benchmark",
          data: {
            role: role.label,
            avg_lpa: salaryData.median,
            min_lpa: salaryData.min,
            max_lpa: salaryData.max,
            currency: salaryData.currency || "INR",
            by_experience: experienceBreakdown.length > 0 ? experienceBreakdown : undefined,
            top_companies: topCompanies.length > 0 ? topCompanies.slice(0, 10) : undefined,
          },
          region: "india",
          role_category: role.slug.split("-")[0],
          source: "ambitionbox",
          collected_at: now,
          expires_at: expires,
        });
      }
    } catch (err) {
      errors.push(`${role.slug}: ${err instanceof Error ? err.message : "Unknown"}`);
    }

    await sleep(2000); // Polite delay between requests
  }

  // Insert rows
  if (rows.length > 0) {
    await supabase
      .from("market_intelligence")
      .delete()
      .eq("source", "ambitionbox");

    const { error } = await supabase
      .from("market_intelligence")
      .insert(rows);

    if (error) {
      console.error("AmbitionBox insert failed:", error);
      return NextResponse.json({ error: "Insert failed" }, { status: 500 });
    }
  }

  console.log(`AmbitionBox scrape: ${rows.length} roles, ${errors.length} errors`);
  return NextResponse.json({
    success: true,
    rows: rows.length,
    errors: errors.length > 0 ? errors : undefined,
  });
}
```

**Step 3: Commit**

```bash
git add src/app/api/intelligence/scrape-ambitionbox/route.ts
git commit -m "feat: add AmbitionBox salary scraper for India market data"
```

---

### Task 4: GitHub Trending + npm Download Trends Scraper

**Files:**
- Create: `src/app/api/intelligence/scrape-tech-trends/route.ts`

**Context:** Uses the public GitHub search API (no auth needed, 10 req/min) and npm registry download API to track tech stack popularity. This helps generate insights like "TypeScript usage grew 15% this month" or "Next.js is the fastest-rising framework."

**Step 1: Create the scraper**

```typescript
// src/app/api/intelligence/scrape-tech-trends/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 120;

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

// Tech frameworks/tools candidates commonly list
const NPM_PACKAGES = [
  { name: "react", label: "React" },
  { name: "next", label: "Next.js" },
  { name: "vue", label: "Vue.js" },
  { name: "angular", label: "Angular" },
  { name: "svelte", label: "Svelte" },
  { name: "express", label: "Express" },
  { name: "nestjs", label: "NestJS" },
  { name: "typescript", label: "TypeScript" },
  { name: "tailwindcss", label: "Tailwind CSS" },
  { name: "prisma", label: "Prisma" },
  { name: "drizzle-orm", label: "Drizzle ORM" },
  { name: "@supabase/supabase-js", label: "Supabase" },
  { name: "firebase", label: "Firebase" },
  { name: "langchain", label: "LangChain" },
  { name: "openai", label: "OpenAI SDK" },
  { name: "@tanstack/react-query", label: "TanStack Query" },
  { name: "zustand", label: "Zustand" },
  { name: "zod", label: "Zod" },
  { name: "fastify", label: "Fastify" },
  { name: "hono", label: "Hono" },
];

const GITHUB_LANGUAGES = [
  "JavaScript", "TypeScript", "Python", "Java", "Go",
  "Rust", "C++", "C#", "Ruby", "Swift", "Kotlin", "PHP",
];

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const now = new Date().toISOString();
  const expires = new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString();
  const rows: Array<Record<string, unknown>> = [];

  // ─── 1. npm download trends (last month vs previous month) ───
  const npmData: Array<{
    package: string;
    label: string;
    last_month: number;
    prev_month: number;
    growth_pct: number;
  }> = [];

  const today = new Date();
  const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
  const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const prevMonthEnd = new Date(today.getFullYear(), today.getMonth() - 1, 0);
  const prevMonthStart = new Date(today.getFullYear(), today.getMonth() - 2, 1);

  const fmt = (d: Date) => d.toISOString().split("T")[0];

  for (const pkg of NPM_PACKAGES) {
    try {
      const [lastRes, prevRes] = await Promise.all([
        fetch(`https://api.npmjs.org/downloads/point/${fmt(lastMonthStart)}:${fmt(lastMonthEnd)}/${pkg.name}`, {
          signal: AbortSignal.timeout(8000),
        }),
        fetch(`https://api.npmjs.org/downloads/point/${fmt(prevMonthStart)}:${fmt(prevMonthEnd)}/${pkg.name}`, {
          signal: AbortSignal.timeout(8000),
        }),
      ]);

      if (lastRes.ok && prevRes.ok) {
        const last = await lastRes.json() as { downloads: number };
        const prev = await prevRes.json() as { downloads: number };

        const growth = prev.downloads > 0
          ? Math.round(((last.downloads - prev.downloads) / prev.downloads) * 100)
          : 0;

        npmData.push({
          package: pkg.name,
          label: pkg.label,
          last_month: last.downloads,
          prev_month: prev.downloads,
          growth_pct: growth,
        });
      }
    } catch {
      // Skip failed packages
    }
    await sleep(100);
  }

  if (npmData.length > 0) {
    // Sort by absolute downloads (most popular)
    const byPopularity = [...npmData].sort((a, b) => b.last_month - a.last_month);
    // Sort by growth rate (fastest rising)
    const byGrowth = [...npmData]
      .filter((d) => d.last_month > 100000) // Filter out tiny packages
      .sort((a, b) => b.growth_pct - a.growth_pct);

    rows.push({
      category: "tech_trend",
      data: {
        by_popularity: byPopularity,
        fastest_growing: byGrowth.slice(0, 10),
        period: `${fmt(lastMonthStart)} to ${fmt(lastMonthEnd)}`,
      },
      source: "npm",
      collected_at: now,
      expires_at: expires,
    });
  }

  // ─── 2. GitHub language popularity (repos created in last 30 days) ───
  const langData: Array<{ language: string; repo_count: number }> = [];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  for (const lang of GITHUB_LANGUAGES) {
    try {
      const res = await fetch(
        `https://api.github.com/search/repositories?q=language:${encodeURIComponent(lang)}+created:>${fmt(thirtyDaysAgo)}&per_page=1`,
        {
          headers: { Accept: "application/vnd.github.v3+json" },
          signal: AbortSignal.timeout(8000),
        }
      );
      if (res.ok) {
        const data = await res.json() as { total_count: number };
        langData.push({ language: lang, repo_count: data.total_count });
      }
    } catch {
      // Skip
    }
    await sleep(3000); // GitHub rate limit: 10 req/min unauthenticated
  }

  if (langData.length > 0) {
    rows.push({
      category: "tech_trend",
      data: {
        languages: langData.sort((a, b) => b.repo_count - a.repo_count),
        period: `last 30 days`,
      },
      source: "github",
      collected_at: now,
      expires_at: expires,
    });
  }

  // Insert
  if (rows.length > 0) {
    await supabase
      .from("market_intelligence")
      .delete()
      .in("source", ["npm", "github"]);

    const { error } = await supabase
      .from("market_intelligence")
      .insert(rows);

    if (error) {
      console.error("Tech trends insert failed:", error);
      return NextResponse.json({ error: "Insert failed" }, { status: 500 });
    }
  }

  console.log(`Tech trends scraped: ${npmData.length} npm packages, ${langData.length} GitHub languages`);
  return NextResponse.json({
    success: true,
    npm_packages: npmData.length,
    github_languages: langData.length,
    rows: rows.length,
  });
}
```

**Step 2: Commit**

```bash
git add src/app/api/intelligence/scrape-tech-trends/route.ts
git commit -m "feat: add GitHub + npm tech trends scraper"
```

---

### Task 5: Internal Data Aggregation + Historical Self-Tracking Cron

**Files:**
- Create: `src/app/api/intelligence/aggregate/route.ts`

**Context:** This combines two functions: (1) aggregates data from our own `external_jobs` table (tag frequency, remote %, salary from listings) and internal tables (JR tech demand, common AI match gaps), and (2) stores a daily snapshot of tag counts for historical trend tracking. Runs daily at 6:30 AM UTC (after job scraper at 6:00 AM).

**Step 1: Create the endpoint**

```typescript
// src/app/api/intelligence/aggregate/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 120;

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const now = new Date().toISOString();
  const expires = new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString();
  const rows: Array<Record<string, unknown>> = [];

  // ─── 1. External jobs: tag frequency, remote %, salary ───
  const { data: jobs } = await supabase
    .from("external_jobs")
    .select("tags, is_remote, salary_min, salary_max, salary_currency, location, company, posted_at")
    .eq("is_active", true);

  if (jobs && jobs.length > 0) {
    const tagCounts: Record<string, number> = {};
    let remoteCount = 0;
    const companyJobs: Record<string, number> = {};
    const salaryByTag: Record<string, number[]> = {};

    for (const job of jobs) {
      if (job.is_remote) remoteCount++;
      if (job.company) {
        companyJobs[job.company] = (companyJobs[job.company] || 0) + 1;
      }
      for (const tag of job.tags || []) {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        if (job.salary_max && job.salary_currency === "USD") {
          if (!salaryByTag[tag]) salaryByTag[tag] = [];
          salaryByTag[tag].push(job.salary_max);
        }
      }
    }

    // Top 30 tech tags
    const topTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30)
      .map(([tag, count]) => ({ tag, count, pct: Math.round((count / jobs.length) * 100) }));

    rows.push({
      category: "tech_demand",
      data: { tags: topTags, total_jobs: jobs.length, snapshot_date: now },
      source: "external_jobs",
      collected_at: now,
      expires_at: expires,
    });

    // Remote work index
    rows.push({
      category: "remote_index",
      data: { remote_pct: Math.round((remoteCount / jobs.length) * 100), remote_count: remoteCount, total: jobs.length },
      source: "external_jobs",
      collected_at: now,
      expires_at: expires,
    });

    // Hiring velocity
    const topCompanies = Object.entries(companyJobs)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([company, count]) => ({ company, count }));

    rows.push({
      category: "hiring_velocity",
      data: { companies: topCompanies },
      source: "external_jobs",
      collected_at: now,
      expires_at: expires,
    });

    // Salary ranges by tag (from external listings)
    const salaryData = Object.entries(salaryByTag)
      .filter(([, vals]) => vals.length >= 3)
      .map(([tag, vals]) => {
        vals.sort((a, b) => a - b);
        return {
          tag,
          sample_size: vals.length,
          p25: vals[Math.floor(vals.length * 0.25)],
          median: vals[Math.floor(vals.length * 0.5)],
          p75: vals[Math.floor(vals.length * 0.75)],
        };
      })
      .sort((a, b) => b.sample_size - a.sample_size)
      .slice(0, 20);

    if (salaryData.length > 0) {
      rows.push({
        category: "salary_range",
        data: { by_tag: salaryData, currency: "USD" },
        source: "external_jobs",
        collected_at: now,
        expires_at: expires,
      });
    }
  }

  // ─── 2. Internal JR tech demand ───
  const { data: jrs } = await supabase
    .from("job_requisitions")
    .select("mandatory_technologies, optional_technologies")
    .eq("published_on_website", true);

  if (jrs && jrs.length > 0) {
    const jrTechCounts: Record<string, number> = {};
    for (const jr of jrs) {
      const techs = [jr.mandatory_technologies, jr.optional_technologies]
        .filter(Boolean)
        .join(", ")
        .split(/[,;]+/)
        .map((t: string) => t.trim().toLowerCase())
        .filter(Boolean);
      for (const t of techs) {
        jrTechCounts[t] = (jrTechCounts[t] || 0) + 1;
      }
    }

    rows.push({
      category: "tech_demand",
      data: {
        tags: Object.entries(jrTechCounts).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([tech, count]) => ({ tech, count })),
        total_jrs: jrs.length,
      },
      role_category: "airful_internal",
      source: "internal_jrs",
      collected_at: now,
      expires_at: expires,
    });
  }

  // ─── 3. Common skill gaps ───
  const { data: matches } = await supabase
    .from("ai_match_results")
    .select("gaps, overall_score")
    .order("scored_at", { ascending: false })
    .limit(500);

  if (matches && matches.length > 0) {
    const gapCounts: Record<string, number> = {};
    let totalScore = 0;
    for (const m of matches) {
      totalScore += m.overall_score || 0;
      for (const gap of m.gaps || []) {
        gapCounts[gap.toLowerCase().trim()] = (gapCounts[gap.toLowerCase().trim()] || 0) + 1;
      }
    }

    rows.push({
      category: "skill_gap",
      data: {
        common_gaps: Object.entries(gapCounts).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([gap, count]) => ({ gap, count, pct: Math.round((count / matches.length) * 100) })),
        avg_score: Math.round(totalScore / matches.length),
        sample_size: matches.length,
      },
      source: "match_results",
      collected_at: now,
      expires_at: expires,
    });
  }

  // ─── 4. Market pulse summary ───
  rows.push({
    category: "market_pulse",
    data: {
      active_external_jobs: jobs?.length || 0,
      published_jrs: jrs?.length || 0,
      recent_matches: matches?.length || 0,
      generated_at: now,
    },
    source: "external_jobs",
    collected_at: now,
    expires_at: expires,
  });

  // ─── Cleanup + Insert ───
  await supabase
    .from("market_intelligence")
    .delete()
    .in("source", ["external_jobs", "internal_jrs", "match_results"])
    .lt("collected_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()); // keep 7 days of history

  const { error } = await supabase
    .from("market_intelligence")
    .insert(rows);

  if (error) {
    console.error("Aggregate insert failed:", error);
    return NextResponse.json({ error: "Insert failed" }, { status: 500 });
  }

  console.log(`Internal aggregation: ${rows.length} rows`);
  return NextResponse.json({ success: true, rows: rows.length });
}
```

**Step 2: Commit**

```bash
git add src/app/api/intelligence/aggregate/route.ts
git commit -m "feat: add internal data aggregation + historical self-tracking cron"
```

---

### Task 6: Update vercel.json with All Cron Schedules

**Files:**
- Modify: `vercel.json`

**Step 1: Add all intelligence cron entries**

The final `vercel.json` should have:

```json
{
  "crons": [
    {
      "path": "/api/jobs/scrape",
      "schedule": "0 6 * * *"
    },
    {
      "path": "/api/match/auto-score",
      "schedule": "*/5 * * * *"
    },
    {
      "path": "/api/intelligence/aggregate",
      "schedule": "30 6 * * *"
    },
    {
      "path": "/api/intelligence/scrape-adzuna",
      "schedule": "0 7 * * *"
    },
    {
      "path": "/api/intelligence/scrape-tech-trends",
      "schedule": "0 8 * * *"
    },
    {
      "path": "/api/intelligence/scrape-ambitionbox",
      "schedule": "0 8 * * 0"
    }
  ]
}
```

Schedule logic:
- 6:00 AM — Job scraper (existing)
- 6:30 AM — Internal aggregation (needs fresh jobs)
- 7:00 AM — Adzuna API (independent)
- 8:00 AM daily — GitHub + npm trends (independent)
- 8:00 AM Sunday — AmbitionBox (weekly, polite scraping)
- Every 5 min — Auto-score (existing)

**Step 2: Commit**

```bash
git add vercel.json
git commit -m "feat: add intelligence cron schedules to vercel.json"
```

---

### Task 7: Insight Generation Endpoint

**Files:**
- Create: `src/app/api/intelligence/generate/route.ts`

**Context:** Called from the dashboard when cached insights are stale or missing. Takes the authenticated candidate's profile + ALL fresh market_intelligence rows (from all 4+ sources), sends to LLM, and caches 3-5 personalized insight cards.

**Step 1: Create the endpoint**

```typescript
// src/app/api/intelligence/generate/route.ts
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

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: candidate } = await supabase
    .from("candidates")
    .select("id, full_name, tech_stack, years_experience, city_of_residence, country_of_residence, highest_qualification, current_ctc_lpa, expected_ctc_lpa, resume_url, linkedin_url, about_self, preferred_cities, ready_to_relocate")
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
    return NextResponse.json({ insights: [], cached: false, message: "No market data yet. Run scrapers first." });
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
    .map((m) => `[${m.category}] (source: ${m.source}, region: ${m.region || "global"}): ${JSON.stringify(m.data)}`)
    .join("\n\n");

  const userPrompt = `=== CANDIDATE PROFILE ===\n${candidateProfile}\n\n=== MARKET DATA FROM MULTIPLE SOURCES ===\n${marketSummary}`;

  const lm = new OpenAI({ baseURL, apiKey });
  const model = process.env.LLM_MODEL || "google/gemma-3-27b-it";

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
      console.error("Failed to parse insight JSON:", content.slice(0, 200));
      return NextResponse.json({ insights: [], error: "Invalid LLM output" });
    }

    if (!Array.isArray(parsed)) {
      return NextResponse.json({ insights: [], error: "LLM returned non-array" });
    }

    // Delete old insights
    await supabase
      .from("candidate_insights")
      .delete()
      .eq("candidate_id", candidate.id);

    // Insert new
    const insightRows = parsed.slice(0, 5).map((insight: Record<string, unknown>, i: number) => ({
      candidate_id: candidate.id,
      insight_type: typeof insight.type === "string" ? insight.type : "profile_tip",
      title: String(insight.title || "").slice(0, 200),
      body: String(insight.body || "").slice(0, 1000),
      cta_label: insight.cta_label ? String(insight.cta_label).slice(0, 50) : null,
      cta_url: insight.cta_url ? String(insight.cta_url) : null,
      relevance_score: typeof insight.relevance === "number" ? insight.relevance : 1 - i * 0.1,
      generated_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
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
    return NextResponse.json({ error: "Failed to generate insights" }, { status: 500 });
  }
}
```

**Step 2: Commit**

```bash
git add src/app/api/intelligence/generate/route.ts
git commit -m "feat: add multi-source insight generation endpoint"
```

---

### Task 8: Insight Card Component + Dashboard Integration

**Files:**
- Create: `src/components/insight-card.tsx`
- Modify: `src/app/(candidate)/portal/page.tsx` — fetch cached insights server-side
- Modify: `src/app/(candidate)/portal/dashboard-client.tsx` — render insight cards, add generate button

**Step 1: Create InsightCard component**

See original plan Task 4 Step 1 (unchanged — the `insight-card.tsx` component with icon mapping, color mapping, dismiss button, and CTA link).

**Step 2: Update dashboard server component**

In `src/app/(candidate)/portal/page.tsx`, after the candidate fetch, add:

```typescript
let insights: Array<Record<string, unknown>> = [];
if (candidateData) {
  const { data: cachedInsights } = await supabase
    .from("candidate_insights")
    .select("*")
    .eq("candidate_id", candidateData.id)
    .gt("expires_at", new Date().toISOString())
    .is("dismissed_at", null)
    .order("relevance_score", { ascending: false })
    .limit(5);
  insights = cachedInsights || [];
}
```

Pass `insights` to `DashboardClient` as a prop.

**Step 3: Update DashboardClient**

Replace the "Coming in Phase 2" Career Intelligence section with real insight cards + generate/loading states. Add `generateInsights()` and `handleDismissInsight()` handlers (see original plan Task 4 Step 3 for full code).

**Step 4: Build and commit**

```bash
npm run build
git add src/components/insight-card.tsx src/app/\(candidate\)/portal/page.tsx src/app/\(candidate\)/portal/dashboard-client.tsx
git commit -m "feat: add career intelligence insight cards to dashboard"
```

---

### Task 9: Deploy + E2E Verification

**Step 1: Set up Adzuna API keys**

1. Sign up at https://developer.adzuna.com/
2. Create an application to get `app_id` and `app_key`
3. Add to Vercel env vars:
   ```
   ADZUNA_APP_ID=<your_app_id>
   ADZUNA_APP_KEY=<your_app_key>
   ```

**Step 2: Deploy**

```bash
git push origin main
```

**Step 3: Seed market data by running all scrapers manually**

```bash
# Internal aggregation (depends on existing external_jobs data)
curl -H "Authorization: Bearer $CRON_SECRET" https://app.airful.work/api/intelligence/aggregate

# Adzuna (salary benchmarks + hiring trends)
curl -H "Authorization: Bearer $CRON_SECRET" https://app.airful.work/api/intelligence/scrape-adzuna

# Tech trends (GitHub + npm)
curl -H "Authorization: Bearer $CRON_SECRET" https://app.airful.work/api/intelligence/scrape-tech-trends

# AmbitionBox (India salaries — run last, takes longest)
curl -H "Authorization: Bearer $CRON_SECRET" https://app.airful.work/api/intelligence/scrape-ambitionbox
```

**Step 4: Verify market data was stored**

```sql
SELECT source, category, count(*), max(collected_at)
FROM market_intelligence
GROUP BY source, category
ORDER BY source, category;
```

Expected: Multiple rows per source (adzuna, ambitionbox, npm, github, external_jobs, internal_jrs, match_results).

**Step 5: Test with Playwright**

1. Open `hub.airful.work`, log in as test candidate
2. Dashboard should show "Generate now" button (or cached insights if already generated)
3. Click "Generate now" → 3-5 insight cards should appear with:
   - Specific data points (e.g. "React demand grew 12%", "median salary ₹12.5 LPA")
   - Appropriate icons per category
   - CTA links to profile or jobs
4. Dismiss a card → verify it disappears and stays dismissed on refresh
5. Check that insights reference data from multiple sources
