import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 120;

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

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
  "JavaScript",
  "TypeScript",
  "Python",
  "Java",
  "Go",
  "Rust",
  "C++",
  "C#",
  "Ruby",
  "Swift",
  "Kotlin",
  "PHP",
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
  const prevMonthStart = new Date(
    today.getFullYear(),
    today.getMonth() - 2,
    1
  );

  const fmt = (d: Date) => d.toISOString().split("T")[0];

  for (const pkg of NPM_PACKAGES) {
    try {
      const [lastRes, prevRes] = await Promise.all([
        fetch(
          `https://api.npmjs.org/downloads/point/${fmt(lastMonthStart)}:${fmt(lastMonthEnd)}/${pkg.name}`,
          { signal: AbortSignal.timeout(8000) }
        ),
        fetch(
          `https://api.npmjs.org/downloads/point/${fmt(prevMonthStart)}:${fmt(prevMonthEnd)}/${pkg.name}`,
          { signal: AbortSignal.timeout(8000) }
        ),
      ]);

      if (lastRes.ok && prevRes.ok) {
        const last = (await lastRes.json()) as { downloads: number };
        const prev = (await prevRes.json()) as { downloads: number };

        const growth =
          prev.downloads > 0
            ? Math.round(
                ((last.downloads - prev.downloads) / prev.downloads) * 100
              )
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
    const byPopularity = [...npmData].sort(
      (a, b) => b.last_month - a.last_month
    );
    const byGrowth = [...npmData]
      .filter((d) => d.last_month > 100000)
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
        const data = (await res.json()) as { total_count: number };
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

    const { error } = await supabase.from("market_intelligence").insert(rows);

    if (error) {
      console.error("Tech trends insert failed:", error);
      return NextResponse.json({ error: "Insert failed" }, { status: 500 });
    }
  }

  console.log(
    `Tech trends scraped: ${npmData.length} npm packages, ${langData.length} GitHub languages`
  );
  return NextResponse.json({
    success: true,
    npm_packages: npmData.length,
    github_languages: langData.length,
    rows: rows.length,
  });
}
