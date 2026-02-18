import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";
import { getServiceById, getPrice } from "@/lib/service-catalog";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { serviceId, inputData } = body;

  const service = getServiceById(serviceId);
  if (!service) {
    return NextResponse.json({ error: "Invalid service" }, { status: 400 });
  }

  // Get candidate for currency detection
  const { data: candidate } = await supabase
    .from("candidates")
    .select("id, country_of_residence")
    .eq("user_id", user.id)
    .single();

  if (!candidate) {
    return NextResponse.json({ error: "Profile not found" }, { status: 400 });
  }

  const currency =
    candidate.country_of_residence?.toLowerCase() === "india" ? "inr" : "usd";
  const amount = getPrice(service, currency);

  // Create service order (pending)
  const { data: order, error: orderError } = await supabase
    .from("service_orders")
    .insert({
      candidate_id: candidate.id,
      service_type: service.id,
      amount,
      currency,
      status: "pending",
      input_data: inputData || null,
    })
    .select("id")
    .single();

  if (orderError) {
    console.error("Order creation failed:", orderError);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }

  // Create Stripe Checkout Session
  const session = await getStripe().checkout.sessions.create({
    ui_mode: "embedded",
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency,
          product_data: {
            name: service.name,
            description: service.description,
          },
          unit_amount: amount,
        },
        quantity: 1,
      },
    ],
    metadata: {
      order_id: order.id,
      service_type: service.id,
      candidate_id: candidate.id,
    },
    return_url: `${request.nextUrl.origin}/portal/tools/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
  });

  // Link Stripe session to order
  await supabase
    .from("service_orders")
    .update({ stripe_session_id: session.id })
    .eq("id", order.id);

  return NextResponse.json({ clientSecret: session.client_secret });
}
