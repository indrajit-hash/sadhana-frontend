import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 120;

const COUNTRIES = [
  { code: "in", name: "india", label: "India" },
  { code: "gb", name: "uk", label: "UK" },
  { code: "us", name: "us", label: "US" },
];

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
    return NextResponse.json(
      { error: "ADZUNA_APP_ID and ADZUNA_APP_KEY not configured" },
      { status: 500 }
    );
  }

  const supabase = createAdminClient();
  const now = new Date().toISOString();
  const expires = new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString();
  const rows: Array<Record<string, unknown>> = [];

  for (const country of COUNTRIES) {
    // 1. Salary histograms for tech roles
    for (const role of TECH_ROLES) {
      const data = (await adzunaFetch(
        `/jobs/${country.code}/histogram?what=${encodeURIComponent(role)}&location0=${country.label}`
      )) as { histogram?: Record<string, number> } | null;

      if (data?.histogram && Object.keys(data.histogram).length > 0) {
        const buckets = Object.entries(data.histogram)
          .map(([salary, count]) => ({ salary: Number(salary), count }))
          .sort((a, b) => a.salary - b.salary);

        const totalCount = buckets.reduce((sum, b) => sum + b.count, 0);
        let cumulative = 0;
        let p25 = 0,
          median = 0,
          p75 = 0;
        for (const b of buckets) {
          cumulative += b.count;
          if (!p25 && cumulative >= totalCount * 0.25) p25 = b.salary;
          if (!median && cumulative >= totalCount * 0.5) median = b.salary;
          if (!p75 && cumulative >= totalCount * 0.75) p75 = b.salary;
        }

        rows.push({
          category: "salary_benchmark",
          data: {
            role,
            buckets,
            p25,
            median,
            p75,
            total_listings: totalCount,
            country: country.name,
          },
          region: country.name,
          role_category: role.split(" ")[0].toLowerCase(),
          source: "adzuna",
          collected_at: now,
          expires_at: expires,
        });
      }
      await sleep(200);
    }

    // 2. Top hiring companies
    const topCompanies = (await adzunaFetch(
      `/jobs/${country.code}/top_companies?what=software+developer&limit=20`
    )) as {
      leaderboard?: Array<{ canonical_name: string; count: number }>;
    } | null;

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
    const history = (await adzunaFetch(
      `/jobs/${country.code}/history?what=software+developer&months=12`
    )) as { month?: Record<string, number> } | null;

    if (history?.month) {
      const months = Object.entries(history.month)
        .map(([month, count]) => ({ month, count }))
        .sort((a, b) => a.month.localeCompare(b.month));

      rows.push({
        category: "hiring_velocity",
        data: {
          history: months,
          country: country.name,
          role: "software developer",
        },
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
    await supabase.from("market_intelligence").delete().eq("source", "adzuna");

    const { error } = await supabase.from("market_intelligence").insert(rows);

    if (error) {
      console.error("Adzuna insert failed:", error);
      return NextResponse.json({ error: "Insert failed" }, { status: 500 });
    }
  }

  console.log(`Adzuna scrape complete: ${rows.length} rows`);
  return NextResponse.json({ success: true, rows: rows.length });
}
