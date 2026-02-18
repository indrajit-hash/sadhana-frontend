import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SERVICE_CATALOG, formatPrice } from "@/lib/service-catalog";
import { OrderDetailClient } from "./order-detail-client";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: order } = await supabase
    .from("service_orders")
    .select("*")
    .eq("id", id)
    .single();

  if (!order) redirect("/portal/tools");

  const { data: deliverable } = await supabase
    .from("service_deliverables")
    .select("*")
    .eq("order_id", id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  const tool = SERVICE_CATALOG.find((s) => s.id === order.service_type);

  return (
    <OrderDetailClient
      order={order}
      deliverable={deliverable}
      toolName={tool?.name || order.service_type}
      formattedPrice={formatPrice(
        order.amount,
        order.currency as "inr" | "usd"
      )}
    />
  );
}
