import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { JRDetail } from "./jr-detail";
import type { JRLookupData } from "@/lib/types";

export const dynamic = "force-dynamic";

async function getJR(id: string) {
  const supabase = await createClient();

  // Fetch JR + lookup tables in parallel
  const [jrRes, statusesRes, clientsRes, eucRes, teamRes] = await Promise.all([
    supabase.from("job_requisitions").select("*").eq("id", id).single(),
    supabase.from("demand_status_definitions").select("id, status_name").order("sort_order"),
    supabase.from("clients").select("id, name").order("name"),
    supabase.from("end_user_clients").select("id, name").order("name"),
    supabase.from("team_members").select("id, first_name, last_name").order("first_name"),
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

  const lookups: JRLookupData = {
    statuses: (statusesRes.data ?? []).map((s) => ({ value: s.id, label: s.status_name })),
    clients: (clientsRes.data ?? []).map((c) => ({ value: c.id, label: c.name })),
    endUserClients: (eucRes.data ?? []).map((e) => ({ value: e.id, label: e.name })),
    teamMembers: (teamRes.data ?? []).map((t: any) => ({ value: t.id, label: `${t.first_name || ""} ${t.last_name || ""}`.trim() })),
  };

  return { jr, taggedCandidates, lookups };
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
      lookups={result.lookups}
    />
  );
}
