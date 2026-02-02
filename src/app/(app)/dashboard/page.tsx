import { createClient } from "@/lib/supabase/server";
import {
  PIPELINE_STAGES,
  getStageForStatus,
  getStageName,
  type PipelineStage,
} from "@/lib/types";
import { DashboardClient, type DashboardData } from "./dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const thirtyDaysAgo = new Date(
    Date.now() - 30 * 24 * 60 * 60 * 1000
  ).toISOString();
  const now = new Date();

  // All non-new statuses (for deriving "new" count by subtraction)
  const nonNewStatuses = [
    ...PIPELINE_STAGES.screening,
    ...PIPELINE_STAGES.testing,
    ...PIPELINE_STAGES.interview,
    ...PIPELINE_STAGES.offer,
    ...PIPELINE_STAGES.closed,
    ...PIPELINE_STAGES.rejected,
  ];

  const nonNewStages = ["screening", "testing", "interview", "offer", "closed", "rejected"] as const;

  const [
    // 0: Total candidate count (exact)
    totalCountRes,
    // 1-6: Pipeline stage counts (exact, one per non-new stage)
    ...restResults
  ] = await Promise.all([
    supabase.from("candidates").select("*", { count: "exact", head: true }),
    // Non-new stage counts
    ...nonNewStages.map((stage) =>
      supabase
        .from("candidates")
        .select("*", { count: "exact", head: true })
        .in("general_status", [...PIPELINE_STAGES[stage]])
    ),
    // 7: Source data (sample for chart)
    supabase
      .from("candidates")
      .select("source_name, general_status")
      .not("source_name", "is", null)
      .limit(5000),
    // 8: JRs
    supabase
      .from("job_requisitions")
      .select(
        "id, status_id, num_open_positions, priority, target_closure_date, actual_closure_date, created_at"
      ),
    // 9: Status definitions
    supabase.from("demand_status_definitions").select("id, status_name"),
    // 10: Financial candidates (with closure date)
    supabase
      .from("candidates")
      .select(
        "final_joining_ctc, revenue_per_candidate, est_revenue_per_candidate, closure_date, current_ctc_lpa, expected_ctc_lpa"
      )
      .not("closure_date", "is", null),
    // 11: Interview count
    supabase.from("interviews").select("*", { count: "exact", head: true }),
    // 12: Recent candidates (30 days)
    supabase
      .from("candidates")
      .select("*", { count: "exact", head: true })
      .gte("created_at", thirtyDaysAgo),
  ]);

  // Destructure the rest (indices shifted by 1 since totalCountRes is index 0)
  const stageCounts = restResults.slice(0, 6) as { count: number | null }[];
  const sourceDataRes = restResults[6] as { data: { source_name: string; general_status: string | null }[] | null };
  const jrRes = restResults[7] as { data: any[] | null };
  const statusDefsRes = restResults[8] as { data: { id: string; status_name: string }[] | null };
  const financialRes = restResults[9] as { data: any[] | null };
  const interviewCountRes = restResults[10] as { count: number | null };
  const recentCountRes = restResults[11] as { count: number | null };

  // --- Pipeline (exact counts) ---
  const totalCandidates = totalCountRes.count || 0;
  const nonNewTotal = stageCounts.reduce((sum, r) => sum + (r.count || 0), 0);
  const newCount = totalCandidates - nonNewTotal;

  const pipelineCounts: Record<PipelineStage, number> = {
    new: newCount,
    screening: stageCounts[0].count || 0,
    testing: stageCounts[1].count || 0,
    interview: stageCounts[2].count || 0,
    offer: stageCounts[3].count || 0,
    closed: stageCounts[4].count || 0,
    rejected: stageCounts[5].count || 0,
  };

  const pipeline = (Object.keys(pipelineCounts) as PipelineStage[]).map(
    (stage) => ({
      stage: getStageName(stage),
      count: pipelineCounts[stage],
    })
  );

  // --- Source Performance (from sample) ---
  const sourceRows = sourceDataRes.data || [];
  const sourceCounts: Record<string, { total: number; qualified: number }> = {};

  for (const c of sourceRows) {
    const name = c.source_name;
    if (!sourceCounts[name]) sourceCounts[name] = { total: 0, qualified: 0 };
    sourceCounts[name].total++;
    const stage = getStageForStatus(c.general_status);
    if (["interview", "offer", "closed"].includes(stage)) {
      sourceCounts[name].qualified++;
    }
  }

  const sources = Object.entries(sourceCounts)
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 8)
    .map(([name, data]) => ({
      name: name.length > 18 ? name.slice(0, 16) + "…" : name,
      total: data.total,
      qualified: data.qualified,
    }));

  // --- JR Health ---
  const jrs = (jrRes.data || []) as {
    id: string;
    status_id: string | null;
    num_open_positions: number | null;
    priority: number | null;
    target_closure_date: string | null;
    actual_closure_date: string | null;
    created_at: string;
  }[];

  const openJRs = jrs.filter((jr) => !jr.actual_closure_date);
  const totalPositions = openJRs.reduce(
    (sum, jr) => sum + (jr.num_open_positions || 1),
    0
  );

  // Priority breakdown
  const priorityCounts: Record<string, number> = {};
  for (const jr of jrs) {
    const label = jr.priority ? `P${jr.priority}` : "Other";
    priorityCounts[label] = (priorityCounts[label] || 0) + 1;
  }
  const jrsByPriority = Object.entries(priorityCounts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([priority, count]) => ({ priority, count }));

  // Aging (open JRs)
  const aging = { over90: 0, d60to90: 0, d30to60: 0, under30: 0 };
  for (const jr of openJRs) {
    const days = Math.floor(
      (now.getTime() - new Date(jr.created_at).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (days > 90) aging.over90++;
    else if (days > 60) aging.d60to90++;
    else if (days > 30) aging.d30to60++;
    else aging.under30++;
  }

  // --- Financial ---
  const financialCandidates = (financialRes.data || []) as {
    final_joining_ctc: number | null;
    revenue_per_candidate: number | null;
    est_revenue_per_candidate: number | null;
    closure_date: string | null;
    current_ctc_lpa: number | null;
    expected_ctc_lpa: number | null;
  }[];

  const monthlyRevenue: Record<string, number> = {};
  let totalEstRevenue = 0;
  let totalActualRevenue = 0;
  const ctcSums = {
    current: 0,
    currentN: 0,
    expected: 0,
    expectedN: 0,
    final: 0,
    finalN: 0,
  };

  for (const c of financialCandidates) {
    if (c.closure_date) {
      const month = c.closure_date.slice(0, 7);
      monthlyRevenue[month] =
        (monthlyRevenue[month] || 0) +
        (c.revenue_per_candidate || c.est_revenue_per_candidate || 0);
    }
    totalEstRevenue += c.est_revenue_per_candidate || 0;
    totalActualRevenue += c.revenue_per_candidate || 0;
    if (c.current_ctc_lpa) {
      ctcSums.current += c.current_ctc_lpa;
      ctcSums.currentN++;
    }
    if (c.expected_ctc_lpa) {
      ctcSums.expected += c.expected_ctc_lpa;
      ctcSums.expectedN++;
    }
    if (c.final_joining_ctc) {
      ctcSums.final += c.final_joining_ctc;
      ctcSums.finalN++;
    }
  }

  const financialMonthly = Object.entries(monthlyRevenue)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, revenue]) => ({ month, revenue }));

  const dashboardData: DashboardData = {
    totalCandidates,
    recentCandidates: recentCountRes.count || 0,
    totalInterviews: interviewCountRes.count || 0,
    openJRs: openJRs.length,
    totalPositions,
    totalJRs: jrs.length,
    pipeline,
    sources,
    jrsByPriority,
    jrAging: aging,
    financialMonthly,
    avgCurrentCTC: ctcSums.currentN
      ? ctcSums.current / ctcSums.currentN
      : 0,
    avgExpectedCTC: ctcSums.expectedN
      ? ctcSums.expected / ctcSums.expectedN
      : 0,
    avgFinalCTC: ctcSums.finalN ? ctcSums.final / ctcSums.finalN : 0,
    totalEstRevenue,
    totalActualRevenue,
  };

  return <DashboardClient data={dashboardData} />;
}
