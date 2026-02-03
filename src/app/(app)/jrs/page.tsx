import { createClient } from "@/lib/supabase/server";
import { JRsClient } from "./jrs-client";

export const dynamic = "force-dynamic";

async function getJRsAndLookups() {
  const supabase = await createClient();
  const [dataRes, countRes, statusesRes, clientsRes] = await Promise.all([
    supabase
      .from("job_requisitions")
      .select(
        "id, jr_number, position_name_text, min_years_exp, comp_range, num_open_positions, preferred_cities, mandatory_technologies, optional_technologies, engagement_type, priority, hiring_industry_type, target_closure_date, naukri_post_status, linkedin_post_status, share_with_partners, published_on_website, status_id, client_id, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("job_requisitions")
      .select("*", { count: "exact", head: true }),
    supabase
      .from("demand_status_definitions")
      .select("id, status_name, sort_order")
      .order("sort_order"),
    supabase
      .from("clients")
      .select("id, name")
      .order("name"),
  ]);

  return {
    jrs: dataRes.data || [],
    totalCount: countRes.count || 0,
    statuses: statusesRes.data || [],
    clients: clientsRes.data || [],
  };
}

export default async function JRsPage() {
  const { jrs, totalCount, statuses, clients } = await getJRsAndLookups();
  return (
    <JRsClient
      initialJRs={jrs}
      totalCount={totalCount}
      statuses={statuses}
      clients={clients}
    />
  );
}
