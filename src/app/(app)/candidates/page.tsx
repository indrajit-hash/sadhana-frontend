import { createClient } from "@/lib/supabase/server";
import { CANDIDATE_COLUMNS, PIPELINE_STAGES } from "@/lib/types";
import type { Candidate, PipelineStage } from "@/lib/types";
import { CandidatesClient } from "./candidates-client";

export const dynamic = "force-dynamic";

interface Sourcer {
  id: string;
  first_name: string | null;
  last_name: string | null;
}

interface ClientLookup {
  id: string;
  name: string;
}

type SortField = "created_at" | "full_name" | "years_experience" | "current_ctc_lpa" | "expected_ctc_lpa";

async function getCandidatesAndLookups(params: Record<string, string | string[] | undefined>): Promise<{
  candidates: Candidate[];
  totalCount: number;
  sourcers: Sourcer[];
  clients: ClientLookup[];
  creators: string[];
}> {
  const supabase = await createClient();

  // Parse URL filter params
  const q = typeof params.q === "string" ? params.q : "";
  const stageParam = typeof params.stage === "string" ? params.stage : "";
  const sourcerParam = typeof params.sourcer === "string" ? params.sourcer : "";
  const clientParam = typeof params.client === "string" ? params.client : "";
  const jrParam = typeof params.jr === "string" ? params.jr : "";
  const ctcMin = typeof params.ctcMin === "string" ? Number(params.ctcMin) : null;
  const ctcMax = typeof params.ctcMax === "string" ? Number(params.ctcMax) : null;
  const createdByParam = typeof params.createdBy === "string" ? params.createdBy : "";
  const sortField = (typeof params.sort === "string" ? params.sort : "created_at") as SortField;
  const sortAsc = params.asc === "true";

  // Build filtered query
  let builder = supabase.from("candidates").select(CANDIDATE_COLUMNS);

  // Text search
  if (q.length >= 2) {
    builder = builder.or(
      `full_name.ilike.%${q}%,email.ilike.%${q}%,tech_stack.ilike.%${q}%,city_of_residence.ilike.%${q}%,resume_text.ilike.%${q}%`
    );
  }

  // Stage filters
  if (stageParam) {
    const stages = stageParam.split(",").filter(Boolean) as PipelineStage[];
    if (stages.length > 0) {
      const allStatuses = stages.flatMap(
        (s) => (PIPELINE_STAGES[s] as unknown as string[]) || []
      );
      if (allStatuses.length > 0) {
        builder = builder.in("general_status", allStatuses);
      }
    }
  }

  // Sourcer filter
  if (sourcerParam) {
    const sourcerIds = sourcerParam.split(",").filter(Boolean);
    if (sourcerIds.length > 0) {
      builder = builder.in("sourcer_id", sourcerIds);
    }
  }

  // Client filter
  if (clientParam) {
    const clientNames = clientParam.split(",").filter(Boolean);
    if (clientNames.length > 0) {
      const clientOr = clientNames.map((n) => `suitable_for_client.ilike.%${n}%`).join(",");
      builder = builder.or(clientOr);
    }
  }

  // Suitable for JR filter
  if (jrParam.length >= 2) {
    builder = builder.ilike("suitable_for_jr", `%${jrParam}%`);
  }

  // CTC range
  if (ctcMin != null && !isNaN(ctcMin)) {
    builder = builder.gte("current_ctc_lpa", ctcMin);
  }
  if (ctcMax != null && !isNaN(ctcMax)) {
    builder = builder.lte("current_ctc_lpa", ctcMax);
  }

  // Created By filter
  if (createdByParam) {
    const names = createdByParam.split(",").filter(Boolean);
    if (names.length > 0) {
      builder = builder.in("created_by_name", names);
    }
  }

  // Build count query with same filters
  let countBuilder = supabase.from("candidates").select("*", { count: "exact", head: true });
  if (q.length >= 2) {
    countBuilder = countBuilder.or(
      `full_name.ilike.%${q}%,email.ilike.%${q}%,tech_stack.ilike.%${q}%,city_of_residence.ilike.%${q}%,resume_text.ilike.%${q}%`
    );
  }
  if (stageParam) {
    const stages = stageParam.split(",").filter(Boolean) as PipelineStage[];
    const allStatuses = stages.flatMap((s) => (PIPELINE_STAGES[s] as unknown as string[]) || []);
    if (allStatuses.length > 0) countBuilder = countBuilder.in("general_status", allStatuses);
  }
  if (sourcerParam) {
    const ids = sourcerParam.split(",").filter(Boolean);
    if (ids.length > 0) countBuilder = countBuilder.in("sourcer_id", ids);
  }
  if (clientParam) {
    const names = clientParam.split(",").filter(Boolean);
    if (names.length > 0) countBuilder = countBuilder.or(names.map((n) => `suitable_for_client.ilike.%${n}%`).join(","));
  }
  if (jrParam.length >= 2) countBuilder = countBuilder.ilike("suitable_for_jr", `%${jrParam}%`);
  if (ctcMin != null && !isNaN(ctcMin)) countBuilder = countBuilder.gte("current_ctc_lpa", ctcMin);
  if (ctcMax != null && !isNaN(ctcMax)) countBuilder = countBuilder.lte("current_ctc_lpa", ctcMax);
  if (createdByParam) {
    const names = createdByParam.split(",").filter(Boolean);
    if (names.length > 0) countBuilder = countBuilder.in("created_by_name", names);
  }

  const [dataRes, countRes, sourcersRes, clientsRes, creatorsRes] = await Promise.all([
    builder
      .order(sortField, { ascending: sortAsc, nullsFirst: false })
      .limit(100),
    countBuilder,
    supabase
      .from("team_members")
      .select("id, first_name, last_name")
      .eq("is_active", true)
      .order("first_name"),
    supabase
      .from("clients")
      .select("id, name")
      .order("name"),
    supabase
      .from("candidates")
      .select("created_by_name")
      .not("created_by_name", "is", null),
  ]);

  // Deduplicate and sort creator names
  const creators = [...new Set(
    (creatorsRes.data || []).map((r: { created_by_name: string }) => r.created_by_name)
  )].sort();

  return {
    candidates: (dataRes.data as Candidate[]) || [],
    totalCount: countRes.count || 0,
    sourcers: (sourcersRes.data as Sourcer[]) || [],
    clients: (clientsRes.data as ClientLookup[]) || [],
    creators,
  };
}

export default async function CandidatesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const { candidates, totalCount, sourcers, clients, creators } = await getCandidatesAndLookups(params);

  return (
    <CandidatesClient
      initialCandidates={candidates}
      totalCount={totalCount}
      sourcers={sourcers}
      clients={clients}
      creators={creators}
    />
  );
}
