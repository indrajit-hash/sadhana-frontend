import { createClient } from "@/lib/supabase/server";
import type { CnxRecruiter } from "@/lib/types";
import { CnxRecruitersClient } from "./cnx-recruiters-client";

export const dynamic = "force-dynamic";

export default async function CnxRecruitersPage() {
  const supabase = await createClient();

  const { data } = await supabase
    .from("cnx_recruiters")
    .select("*")
    .order("name");

  return <CnxRecruitersClient recruiters={(data as CnxRecruiter[]) || []} />;
}
