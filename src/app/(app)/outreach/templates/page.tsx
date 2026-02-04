import { createClient } from "@/lib/supabase/server";
import type { EmailTemplate } from "@/lib/outreach-types";
import { TemplatesClient } from "./templates-client";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const supabase = await createClient();

  const { data: templates } = await supabase
    .from("email_templates")
    .select("*")
    .order("category")
    .order("name");

  return (
    <TemplatesClient templates={(templates as EmailTemplate[]) || []} />
  );
}
