import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { CandidateDetail } from "./candidate-detail";

export const dynamic = "force-dynamic";

async function getCandidate(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("candidates")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) return null;

  // Get technologies from junction table
  const { data: techData } = await supabase
    .from("candidate_technologies")
    .select("technology_id, technologies(name, category)")
    .eq("candidate_id", id);

  return {
    candidate: data,
    technologies:
      techData?.map((t: any) => ({
        name: t.technologies?.name || "Unknown",
        category: t.technologies?.category || null,
      })) || [],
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
    />
  );
}
