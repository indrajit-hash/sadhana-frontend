import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { JRDetail } from "./jr-detail";

export const dynamic = "force-dynamic";

async function getJR(id: string) {
  const supabase = await createClient();
  const { data: jr, error } = await supabase
    .from("job_requisitions")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !jr) return null;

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

  return { jr, taggedCandidates };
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
    <JRDetail jr={result.jr} taggedCandidates={result.taggedCandidates} />
  );
}
