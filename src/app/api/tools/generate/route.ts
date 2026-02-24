import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getToolPrompt } from "@/lib/tool-prompts";
import OpenAI from "openai";

export const maxDuration = 120;

export async function POST(request: NextRequest) {
  // Auth: only callable by webhook/internal
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { orderId } = await request.json();
  if (!orderId) {
    return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
  }

  const supabase = createAdminClient();

  // Fetch order
  const { data: order, error: orderError } = await supabase
    .from("service_orders")
    .select("*")
    .eq("id", orderId)
    .single();

  if (orderError || !order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (order.status !== "paid") {
    return NextResponse.json(
      { error: "Order not in paid status" },
      { status: 400 }
    );
  }

  // Mark as processing
  await supabase
    .from("service_orders")
    .update({ status: "processing" })
    .eq("id", orderId);

  // Fetch candidate profile
  const { data: candidate } = await supabase
    .from("candidates")
    .select(
      "id, full_name, tech_stack, years_experience, city_of_residence, country_of_residence, resume_text, previous_work_exp, expected_ctc_lpa, highest_qualification"
    )
    .eq("id", order.candidate_id)
    .single();

  if (!candidate) {
    await supabase
      .from("service_orders")
      .update({ status: "failed" })
      .eq("id", orderId);
    return NextResponse.json(
      { error: "Candidate not found" },
      { status: 404 }
    );
  }

  // Fetch market intelligence for context
  const { data: marketData } = await supabase
    .from("market_intelligence")
    .select("category, data, region, source")
    .gt("expires_at", new Date().toISOString())
    .order("collected_at", { ascending: false })
    .limit(10);

  const marketContext =
    marketData && marketData.length > 0
      ? marketData
          .map(
            (m) =>
              `[${m.source}/${m.category}/${m.region || "global"}]: ${JSON.stringify(m.data).slice(0, 200)}`
          )
          .join("\n")
      : "";

  // Build prompt
  const prompt = getToolPrompt(order.service_type, {
    candidateName: candidate.full_name || "Candidate",
    techStack: candidate.tech_stack || "",
    yearsExperience: candidate.years_experience,
    location:
      [candidate.city_of_residence, candidate.country_of_residence]
        .filter(Boolean)
        .join(", ") || "",
    resumeText: candidate.resume_text || "",
    inputData: (order.input_data as Record<string, string>) || {},
    marketContext,
  });

  // Call LLM
  const baseURL = process.env.LLM_BASE_URL;
  const apiKey = process.env.LLM_API_KEY;

  if (!baseURL || !apiKey) {
    await supabase
      .from("service_orders")
      .update({ status: "failed" })
      .eq("id", orderId);
    return NextResponse.json({ error: "LLM not configured" }, { status: 500 });
  }

  try {
    const lm = new OpenAI({ baseURL, apiKey });
    const model = process.env.LLM_MODEL || "google/gemini-2.5-flash";

    const completion = await lm.chat.completions.create({
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 4000,
    });

    const content = completion.choices[0]?.message?.content;

    if (!content) {
      throw new Error("Empty LLM response");
    }

    // Store deliverable
    await supabase.from("service_deliverables").insert({
      order_id: orderId,
      content_type: "markdown",
      content,
      metadata: {
        model,
        service_type: order.service_type,
        tokens: completion.usage?.total_tokens,
      },
    });

    // Mark delivered
    await supabase
      .from("service_orders")
      .update({ status: "delivered", delivered_at: new Date().toISOString() })
      .eq("id", orderId);

    return NextResponse.json({ success: true, orderId });
  } catch (err) {
    console.error("LLM generation failed:", err);
    await supabase
      .from("service_orders")
      .update({ status: "failed" })
      .eq("id", orderId);
    return NextResponse.json(
      { error: "Generation failed" },
      { status: 500 }
    );
  }
}
