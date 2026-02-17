import { createClient } from "@/lib/supabase/server";
import { JRsClient } from "./jrs-client";

export const dynamic = "force-dynamic";

const JR_COLUMNS = "id, jr_number, position_name_text, min_years_exp, comp_range, num_open_positions, preferred_cities, mandatory_technologies, optional_technologies, engagement_type, priority, hiring_industry_type, target_closure_date, naukri_post_status, linkedin_post_status, share_with_partners, published_on_website, status_id, client_id, created_by_name, created_at, updated_at";

type SortField = "updated_at" | "created_at" | "priority" | "target_closure_date";

async function getJRsAndLookups(params: Record<string, string | string[] | undefined>) {
  const supabase = await createClient();

  // Parse URL filter params
  const q = typeof params.q === "string" ? params.q : "";
  const statusParam = typeof params.status === "string" ? params.status : "";
  const priorityParam = typeof params.priority === "string" ? params.priority : "";
  const clientParam = typeof params.client === "string" ? params.client : "";
  const publishedParam = typeof params.published === "string" ? params.published : "";
  const naukriParam = typeof params.naukri === "string" ? params.naukri : "";
  const createdByParam = typeof params.createdBy === "string" ? params.createdBy : "";
  const sortField = (typeof params.sort === "string" ? params.sort : "updated_at") as SortField;
  const sortAsc = params.asc === "true";

  // Build filtered query
  let builder = supabase.from("job_requisitions").select(JR_COLUMNS);

  if (q.length >= 2) {
    builder = builder.or(
      `jr_number.ilike.%${q}%,position_name_text.ilike.%${q}%,mandatory_technologies.ilike.%${q}%,preferred_cities.ilike.%${q}%`
    );
  }
  if (statusParam) {
    const ids = statusParam.split(",").filter(Boolean);
    if (ids.length > 0) builder = builder.in("status_id", ids);
  }
  if (priorityParam) {
    const priorities = priorityParam.split(",").map(Number).filter((n) => !isNaN(n));
    if (priorities.length > 0) builder = builder.in("priority", priorities);
  }
  if (clientParam) {
    const ids = clientParam.split(",").filter(Boolean);
    if (ids.length > 0) builder = builder.in("client_id", ids);
  }
  if (publishedParam === "true") builder = builder.eq("published_on_website", true);
  if (publishedParam === "false") builder = builder.eq("published_on_website", false);
  if (naukriParam) {
    const vals = naukriParam.split(",").filter(Boolean);
    if (vals.length > 0) builder = builder.in("naukri_post_status", vals);
  }
  if (createdByParam) {
    const names = createdByParam.split(",").filter(Boolean);
    if (names.length > 0) builder = builder.in("created_by_name", names);
  }

  // Count query with same filters
  let countBuilder = supabase.from("job_requisitions").select("*", { count: "exact", head: true });
  if (q.length >= 2) {
    countBuilder = countBuilder.or(
      `jr_number.ilike.%${q}%,position_name_text.ilike.%${q}%,mandatory_technologies.ilike.%${q}%,preferred_cities.ilike.%${q}%`
    );
  }
  if (statusParam) {
    const ids = statusParam.split(",").filter(Boolean);
    if (ids.length > 0) countBuilder = countBuilder.in("status_id", ids);
  }
  if (priorityParam) {
    const priorities = priorityParam.split(",").map(Number).filter((n) => !isNaN(n));
    if (priorities.length > 0) countBuilder = countBuilder.in("priority", priorities);
  }
  if (clientParam) {
    const ids = clientParam.split(",").filter(Boolean);
    if (ids.length > 0) countBuilder = countBuilder.in("client_id", ids);
  }
  if (publishedParam === "true") countBuilder = countBuilder.eq("published_on_website", true);
  if (publishedParam === "false") countBuilder = countBuilder.eq("published_on_website", false);
  if (naukriParam) {
    const vals = naukriParam.split(",").filter(Boolean);
    if (vals.length > 0) countBuilder = countBuilder.in("naukri_post_status", vals);
  }
  if (createdByParam) {
    const names = createdByParam.split(",").filter(Boolean);
    if (names.length > 0) countBuilder = countBuilder.in("created_by_name", names);
  }

  const [dataRes, countRes, statusesRes, clientsRes, creatorsRes] = await Promise.all([
    builder
      .order(sortField, { ascending: sortAsc, nullsFirst: false })
      .limit(100),
    countBuilder,
    supabase
      .from("demand_status_definitions")
      .select("id, status_name, sort_order")
      .order("sort_order"),
    supabase
      .from("clients")
      .select("id, name")
      .order("name"),
    supabase
      .from("job_requisitions")
      .select("created_by_name")
      .not("created_by_name", "is", null),
  ]);

  // Deduplicate and sort creator names
  const creators = [...new Set(
    (creatorsRes.data || []).map((r: { created_by_name: string }) => r.created_by_name)
  )].sort();

  return {
    jrs: dataRes.data || [],
    totalCount: countRes.count || 0,
    statuses: statusesRes.data || [],
    clients: clientsRes.data || [],
    creators,
  };
}

export default async function JRsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const { jrs, totalCount, statuses, clients, creators } = await getJRsAndLookups(params);
  return (
    <JRsClient
      initialJRs={jrs}
      totalCount={totalCount}
      statuses={statuses}
      clients={clients}
      creators={creators}
    />
  );
}
