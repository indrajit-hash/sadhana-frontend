import { createClient } from "@/lib/supabase/server";
import { ToolsClient } from "./tools-client";

export const dynamic = "force-dynamic";

export default async function ToolsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  // Fetch candidate for currency detection + profile context
  const { data: candidate } = await supabase
    .from("candidates")
    .select("id, country_of_residence, resume_text, tech_stack")
    .eq("user_id", user.id)
    .single();

  // Fetch past orders
  const { data: orders } = await supabase
    .from("service_orders")
    .select("id, service_type, status, created_at, delivered_at")
    .order("created_at", { ascending: false });

  const currency =
    candidate?.country_of_residence?.toLowerCase() === "india" ? "inr" : "usd";

  return (
    <ToolsClient
      currency={currency as "inr" | "usd"}
      orders={orders || []}
      hasResume={!!candidate?.resume_text}
      hasTechStack={!!candidate?.tech_stack}
    />
  );
}
