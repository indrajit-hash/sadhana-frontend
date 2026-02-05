import { createClient } from "@/lib/supabase/server";
import { CANDIDATE_COLUMNS } from "@/lib/types";
import type { Candidate } from "@/lib/types";
import { CandidatesClient } from "./candidates-client";

export const dynamic = "force-dynamic";

interface Sourcer {
  id: string;
  full_name: string | null;
}

async function getCandidatesAndLookups(): Promise<{
  candidates: Candidate[];
  totalCount: number;
  sourcers: Sourcer[];
}> {
  const supabase = await createClient();
  const [dataRes, countRes, sourcersRes] = await Promise.all([
    supabase
      .from("candidates")
      .select(CANDIDATE_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("candidates")
      .select("*", { count: "exact", head: true }),
    supabase
      .from("profiles")
      .select("id, full_name:display_name")
      .not("team_member_id", "is", null)
      .order("display_name"),
  ]);

  return {
    candidates: (dataRes.data as Candidate[]) || [],
    totalCount: countRes.count || 0,
    sourcers: (sourcersRes.data as Sourcer[]) || [],
  };
}

export default async function CandidatesPage() {
  const { candidates, totalCount, sourcers } = await getCandidatesAndLookups();

  return (
    <CandidatesClient
      initialCandidates={candidates}
      totalCount={totalCount}
      sourcers={sourcers}
    />
  );
}
