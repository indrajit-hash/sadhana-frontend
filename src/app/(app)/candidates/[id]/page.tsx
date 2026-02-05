import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { CandidateDetail } from "./candidate-detail";
import type { CandidateLookupData, Interview, Comment } from "@/lib/types";
import type { ActivityLogEntry } from "@/components/activity-timeline";
import type { EmailTemplate, CandidateCommunication } from "@/lib/outreach-types";
import type { AIMatchResult } from "@/lib/ai-match-types";

export const dynamic = "force-dynamic";

async function getCandidate(id: string) {
  const supabase = await createClient();

  // Fetch candidate + technologies + interviews + activity + lookup tables in parallel
  const [candidateRes, techRes, interviewsRes, activityRes, teamRes, jrRes, commsRes, templatesRes, matchRes, commentsRes] = await Promise.all([
    supabase.from("candidates").select("*").eq("id", id).single(),
    supabase
      .from("candidate_technologies")
      .select("technology_id, technologies(name, category)")
      .eq("candidate_id", id),
    supabase
      .from("interviews")
      .select("*")
      .eq("candidate_id", id)
      .order("interview_date", { ascending: false, nullsFirst: false }),
    supabase
      .from("activity_log")
      .select("*, actor:profiles!actor_id(full_name:display_name)")
      .eq("entity_type", "candidate")
      .eq("entity_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("team_members").select("id, first_name, last_name").order("first_name"),
    supabase.from("job_requisitions").select("id, jr_number, position_name_text").order("jr_number"),
    supabase
      .from("candidate_communications")
      .select("*")
      .eq("candidate_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("email_templates")
      .select("*")
      .order("category")
      .order("name"),
    supabase
      .from("ai_match_results")
      .select("*, job_requisitions(jr_number, position_name_text)")
      .eq("candidate_id", id)
      .order("overall_score", { ascending: false }),
    supabase
      .from("comments")
      .select("*")
      .eq("entity_type", "candidate")
      .eq("entity_id", id)
      .order("created_at", { ascending: true }),
  ]);

  if (candidateRes.error || !candidateRes.data) return null;

  const lookups: CandidateLookupData = {
    teamMembers: (teamRes.data ?? []).map((t: any) => ({ value: t.id, label: `${t.first_name || ""} ${t.last_name || ""}`.trim() })),
    // Use jr_number as value (not id) to match existing suitable_for_jr text data
    jobRequisitions: (jrRes.data ?? [])
      .filter((j) => j.jr_number) // Exclude JRs without a number
      .map((j) => ({
        value: j.jr_number!,
        label: `${j.jr_number} · ${j.position_name_text || "Untitled"}`,
      })),
  };

  return {
    candidate: candidateRes.data,
    technologies:
      techRes.data?.map((t: any) => ({
        name: t.technologies?.name || "Unknown",
        category: t.technologies?.category || null,
      })) || [],
    interviews: (interviewsRes.data as Interview[]) || [],
    activities: (activityRes.data as ActivityLogEntry[]) || [],
    lookups,
    communications: (commsRes.data as CandidateCommunication[]) || [],
    templates: (templatesRes.data as EmailTemplate[]) || [],
    matchResults: (matchRes.data || []).map((m: any) => ({
      ...m,
      jr_number: m.job_requisitions?.jr_number || null,
      position_name: m.job_requisitions?.position_name_text || null,
    })) as AIMatchResult[],
    availableJRs: (jrRes.data ?? []).map((j: any) => ({
      id: j.id,
      jr_number: j.jr_number,
      position_name: j.position_name_text,
    })),
    comments: await enrichCommentAuthors(supabase, (commentsRes.data as Comment[]) || []),
  };
}

async function enrichCommentAuthors(supabase: any, comments: Comment[]): Promise<Comment[]> {
  if (comments.length === 0) return comments;
  const authorIds = [...new Set(comments.map((c) => c.author_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", authorIds);
  const map = new Map<string, { full_name: string | null; email: string | null }>();
  profiles?.forEach((p: any) => map.set(p.id, { full_name: p.display_name, email: null }));
  return comments.map((c) => ({ ...c, author: map.get(c.author_id) ?? null }));
}

export default async function CandidateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getCandidate(id);

  if (!result) notFound();

  return (
    <CandidateDetail
      candidate={result.candidate}
      technologies={result.technologies}
      interviews={result.interviews}
      activities={result.activities}
      lookups={result.lookups}
      communications={result.communications}
      templates={result.templates}
      matchResults={result.matchResults}
      availableJRs={result.availableJRs}
      comments={result.comments}
    />
  );
}
