import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { JRDetail } from "./jr-detail";
import type { JRLookupData, Comment } from "@/lib/types";
import type { ActivityLogEntry } from "@/components/activity-timeline";
import type { AIMatchResult } from "@/lib/ai-match-types";

export const dynamic = "force-dynamic";

async function getJR(id: string) {
  const supabase = await createClient();

  // Fetch JR + activity + lookup tables in parallel
  const [jrRes, activityRes, statusesRes, clientsRes, eucRes, teamRes, cnxRecRes, commentsRes] = await Promise.all([
    supabase.from("job_requisitions").select("*").eq("id", id).single(),
    supabase
      .from("activity_log")
      .select("*, actor:profiles!actor_id(full_name, email)")
      .eq("entity_type", "job_requisition")
      .eq("entity_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("demand_status_definitions").select("id, status_name").order("sort_order"),
    supabase.from("clients").select("id, name").order("name"),
    supabase.from("end_user_clients").select("id, name").order("name"),
    supabase.from("team_members").select("id, first_name, last_name").order("first_name"),
    supabase.from("cnx_recruiters").select("id, name").eq("status", "active").order("name"),
    supabase
      .from("comments")
      .select("*, author:profiles!author_id(full_name, email)")
      .eq("entity_type", "job_requisition")
      .eq("entity_id", id)
      .order("created_at", { ascending: true }),
  ]);

  if (jrRes.error || !jrRes.data) return null;
  const jr = jrRes.data;

  // Get candidates tagged to this JR (via suitable_for_jr text match)
  const jrNumber = jr.jr_number;
  let taggedCandidates: any[] = [];
  if (jrNumber) {
    const { data } = await supabase
      .from("candidates")
      .select(
        "id, full_name, first_name, email, city_of_residence, years_experience, tech_stack, general_status, source_name"
      )
      .ilike("suitable_for_jr", `%${jrNumber}%`)
      .limit(50);
    taggedCandidates = data || [];
  }

  // Fetch AI match results for this JR
  const { data: matchData } = await supabase
    .from("ai_match_results")
    .select("*, candidates(full_name)")
    .eq("job_requisition_id", id)
    .order("overall_score", { ascending: false });

  const matchResults: AIMatchResult[] = (matchData || []).map((m: any) => ({
    ...m,
    candidate_name: m.candidates?.full_name || null,
  }));

  const lookups: JRLookupData = {
    statuses: (statusesRes.data ?? []).map((s) => ({ value: s.id, label: s.status_name })),
    clients: (clientsRes.data ?? []).map((c) => ({ value: c.id, label: c.name })),
    endUserClients: (eucRes.data ?? []).map((e) => ({ value: e.id, label: e.name })),
    teamMembers: (teamRes.data ?? []).map((t: any) => ({ value: t.id, label: `${t.first_name || ""} ${t.last_name || ""}`.trim() })),
    cnxRecruiters: (cnxRecRes.data ?? []).map((r: any) => ({ value: r.id, label: r.name })),
  };

  return {
    jr,
    taggedCandidates,
    activities: (activityRes.data as ActivityLogEntry[]) || [],
    lookups,
    matchResults,
    comments: (commentsRes.data as Comment[]) || [],
  };
}

export default async function JRDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getJR(id);
  if (!result) notFound();

  return (
    <JRDetail
      jr={result.jr}
      taggedCandidates={result.taggedCandidates}
      activities={result.activities}
      lookups={result.lookups}
      matchResults={result.matchResults}
      comments={result.comments}
    />
  );
}
