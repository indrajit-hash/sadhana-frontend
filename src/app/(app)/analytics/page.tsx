import { createClient } from "@/lib/supabase/server";
import {
  PIPELINE_STAGES,
  getStageForStatus,
  getStageName,
  type PipelineStage,
} from "@/lib/types";
import { AnalyticsClient, type AnalyticsData, type RecruiterMetrics } from "./analytics-client";

export const dynamic = "force-dynamic";

function computeStartDate(range: string): string | null {
  const now = Date.now();
  switch (range) {
    case "7d":
      return new Date(now - 7 * 86400000).toISOString();
    case "30d":
      return new Date(now - 30 * 86400000).toISOString();
    case "90d":
      return new Date(now - 90 * 86400000).toISOString();
    default:
      return null; // all time
  }
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const params = await searchParams;
  const range = params.range || "30d";
  const startDate = computeStartDate(range);
  const supabase = await createClient();

  // Parallel queries
  const candidatesQuery = supabase
    .from("candidates")
    .select(
      "sourcer_id, general_status, source_name, created_at, closure_date, revenue_per_candidate, date_of_joining, suitable_for_jr"
    )
    .not("sourcer_id", "is", null);

  if (startDate) {
    candidatesQuery.gte("created_at", startDate);
  }

  const [candidatesRes, sourcersRes, jrRevenueRes] = await Promise.all([
    candidatesQuery.limit(10000),
    supabase
      .from("team_members")
      .select("id, first_name, last_name"),
    supabase
      .from("job_requisitions")
      .select("jr_number, est_revenue_per_candidate")
      .not("est_revenue_per_candidate", "is", null),
  ]);

  const candidates = candidatesRes.data || [];
  const sourcers = sourcersRes.data || [];

  // Build JR revenue lookup: jr_number → est_revenue_per_candidate
  const jrRevenue: Record<string, number> = {};
  for (const jr of jrRevenueRes.data || []) {
    if (jr.jr_number && jr.est_revenue_per_candidate) {
      jrRevenue[jr.jr_number] = jr.est_revenue_per_candidate;
    }
  }

  // Helper: get revenue for a candidate (actual > JR estimate > 0)
  function getRevenue(c: (typeof candidates)[0]): number {
    if (c.revenue_per_candidate) return c.revenue_per_candidate;
    if (c.suitable_for_jr && jrRevenue[c.suitable_for_jr]) return jrRevenue[c.suitable_for_jr];
    return 0;
  }

  // Build sourcer name lookup
  const sourcerNames: Record<string, string> = {};
  for (const s of sourcers) {
    const name = `${s.first_name || ""} ${s.last_name || ""}`.trim();
    sourcerNames[s.id] = name || "Unknown";
  }

  // Group candidates by sourcer
  const bySourcer: Record<string, typeof candidates> = {};
  for (const c of candidates) {
    const sid = c.sourcer_id!;
    if (!bySourcer[sid]) bySourcer[sid] = [];
    bySourcer[sid].push(c);
  }

  // Compute per-recruiter metrics
  const closedStatuses = new Set([
    ...PIPELINE_STAGES.closed,
    ...PIPELINE_STAGES.offer,
  ]);

  const recruiters: RecruiterMetrics[] = Object.entries(bySourcer)
    .map(([sourcerId, cands]) => {
      const submissions = cands.length;
      const conversions = cands.filter((c) =>
        closedStatuses.has(c.general_status || "")
      ).length;
      const revenue = cands
        .filter((c) => closedStatuses.has(c.general_status || ""))
        .reduce((sum, c) => sum + getRevenue(c), 0);

      // Time to hire: days from created_at to closure_date (for closed candidates)
      const hireTimes = cands
        .filter((c) => c.closure_date && c.created_at)
        .map((c) => {
          const created = new Date(c.created_at!).getTime();
          const closed = new Date(c.closure_date!).getTime();
          return Math.max(0, (closed - created) / 86400000);
        });
      const avgTimeToHireDays =
        hireTimes.length > 0
          ? Math.round(
              hireTimes.reduce((a, b) => a + b, 0) / hireTimes.length
            )
          : 0;

      // Pipeline breakdown
      const pipelineBreakdown: Record<string, number> = {};
      for (const stage of [
        "new",
        "screening",
        "testing",
        "interview",
        "offer",
        "closed",
        "rejected",
      ] as PipelineStage[]) {
        pipelineBreakdown[getStageName(stage)] = 0;
      }
      for (const c of cands) {
        const stage = getStageForStatus(c.general_status);
        const name = getStageName(stage);
        pipelineBreakdown[name] = (pipelineBreakdown[name] || 0) + 1;
      }

      // Source breakdown (top 5)
      const sourceMap: Record<string, { total: number; qualified: number }> = {};
      for (const c of cands) {
        const src = c.source_name || "Unknown";
        if (!sourceMap[src]) sourceMap[src] = { total: 0, qualified: 0 };
        sourceMap[src].total++;
        const stage = getStageForStatus(c.general_status);
        if (stage !== "new" && stage !== "rejected") {
          sourceMap[src].qualified++;
        }
      }
      const sourceBreakdown = Object.entries(sourceMap)
        .map(([source, { total, qualified }]) => ({ source, count: total, qualified }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Monthly trend (submissions and closures by month)
      const monthlyMap: Record<string, { submissions: number; closures: number }> = {};
      for (const c of cands) {
        if (c.created_at) {
          const m = c.created_at.slice(0, 7); // YYYY-MM
          if (!monthlyMap[m]) monthlyMap[m] = { submissions: 0, closures: 0 };
          monthlyMap[m].submissions++;
        }
        if (c.closure_date) {
          const m = c.closure_date.slice(0, 7);
          if (!monthlyMap[m]) monthlyMap[m] = { submissions: 0, closures: 0 };
          monthlyMap[m].closures++;
        }
      }
      const monthlyTrend = Object.entries(monthlyMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, data]) => ({ month, ...data }));

      return {
        id: sourcerId,
        name: sourcerNames[sourcerId] || "Unknown",
        submissions,
        conversions,
        conversionRate: submissions > 0 ? Math.round((conversions / submissions) * 100) : 0,
        revenue,
        avgTimeToHireDays,
        pipelineBreakdown,
        sourceBreakdown,
        monthlyTrend,
      };
    })
    .sort((a, b) => b.submissions - a.submissions);

  // Totals
  const totals = {
    totalSubmissions: candidates.length,
    totalConversions: candidates.filter((c) =>
      closedStatuses.has(c.general_status || "")
    ).length,
    totalRevenue: candidates
      .filter((c) => closedStatuses.has(c.general_status || ""))
      .reduce((sum, c) => sum + getRevenue(c), 0),
    avgTimeToHire: (() => {
      const times = candidates
        .filter((c) => c.closure_date && c.created_at)
        .map((c) => {
          const created = new Date(c.created_at!).getTime();
          const closed = new Date(c.closure_date!).getTime();
          return Math.max(0, (closed - created) / 86400000);
        });
      return times.length > 0
        ? Math.round(times.reduce((a, b) => a + b, 0) / times.length)
        : 0;
    })(),
  };

  const data: AnalyticsData = {
    recruiters,
    range,
    totals,
  };

  return <AnalyticsClient data={data} />;
}
