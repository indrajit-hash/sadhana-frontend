import { createClient } from "@/lib/supabase/server";
import { CANDIDATE_COLUMNS } from "@/lib/types";
import type { Candidate } from "@/lib/types";
import { CandidatesClient } from "./candidates-client";

export const dynamic = "force-dynamic";

async function getCandidates(): Promise<{
  candidates: Candidate[];
  totalCount: number;
}> {
  const supabase = await createClient();
  const [dataRes, countRes] = await Promise.all([
    supabase
      .from("candidates")
      .select(CANDIDATE_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("candidates")
      .select("*", { count: "exact", head: true }),
  ]);

  return {
    candidates: (dataRes.data as Candidate[]) || [],
    totalCount: countRes.count || 0,
  };
}

export default async function CandidatesPage() {
  const { candidates, totalCount } = await getCandidates();

  return <CandidatesClient initialCandidates={candidates} totalCount={totalCount} />;
}
