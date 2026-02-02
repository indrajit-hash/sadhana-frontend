import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { CandidateDetail } from "./candidate-detail";
import type { CandidateLookupData } from "@/lib/types";

export const dynamic = "force-dynamic";

async function getCandidate(id: string) {
  const supabase = await createClient();

  // Fetch candidate + technologies + lookup tables in parallel
  const [candidateRes, techRes, teamRes] = await Promise.all([
    supabase.from("candidates").select("*").eq("id", id).single(),
    supabase
      .from("candidate_technologies")
      .select("technology_id, technologies(name, category)")
      .eq("candidate_id", id),
    supabase.from("team_members").select("id, full_name").order("full_name"),
  ]);

  if (candidateRes.error || !candidateRes.data) return null;

  const lookups: CandidateLookupData = {
    teamMembers: (teamRes.data ?? []).map((t) => ({ value: t.id, label: t.full_name })),
  };

  return {
    candidate: candidateRes.data,
    technologies:
      techRes.data?.map((t: any) => ({
        name: t.technologies?.name || "Unknown",
        category: t.technologies?.category || null,
      })) || [],
    lookups,
  };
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
      lookups={result.lookups}
    />
  );
}
