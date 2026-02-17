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
    .select(
      "tags, is_remote, salary_min, salary_max, salary_currency, location, company, posted_at"
    )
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
      .map(([tag, count]) => ({
        tag,
        count,
        pct: Math.round((count / jobs.length) * 100),
      }));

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
      data: {
        remote_pct: Math.round((remoteCount / jobs.length) * 100),
        remote_count: remoteCount,
        total: jobs.length,
      },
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
        tags: Object.entries(jrTechCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 20)
          .map(([tech, count]) => ({ tech, count })),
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
        gapCounts[gap.toLowerCase().trim()] =
          (gapCounts[gap.toLowerCase().trim()] || 0) + 1;
      }
    }

    rows.push({
      category: "skill_gap",
      data: {
        common_gaps: Object.entries(gapCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 15)
          .map(([gap, count]) => ({
            gap,
            count,
            pct: Math.round((count / matches.length) * 100),
          })),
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
    .lt(
      "collected_at",
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    ); // keep 7 days of history

  const { error } = await supabase.from("market_intelligence").insert(rows);

  if (error) {
    console.error("Aggregate insert failed:", error);
    return NextResponse.json({ error: "Insert failed" }, { status: 500 });
  }

  console.log(`Internal aggregation: ${rows.length} rows`);
  return NextResponse.json({ success: true, rows: rows.length });
}
