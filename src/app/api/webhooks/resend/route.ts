import { NextRequest, NextResponse } from "next/server";
import { Resend, type WebhookEventPayload } from "resend";
import { createAdminClient } from "@/lib/supabase/admin";

let _resend: Resend | null = null;
function getResend() {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY);
  return _resend;
}

// Status priority — only upgrade, never downgrade
const STATUS_PRIORITY: Record<string, number> = {
  draft: 0,
  sent: 1,
  delivered: 2,
  opened: 3,
  bounced: 10,
  failed: 10,
};

// Which events update the communication status column
const EVENT_TO_STATUS: Record<string, string> = {
  "email.delivered": "delivered",
  "email.opened": "opened",
  "email.bounced": "bounced",
  "email.failed": "failed",
};

export async function POST(request: NextRequest) {
  try {
    // Read raw body for signature verification
    const rawBody = await request.text();

    const svixId = request.headers.get("svix-id");
    const svixTimestamp = request.headers.get("svix-timestamp");
    const svixSignature = request.headers.get("svix-signature");

    if (!svixId || !svixTimestamp || !svixSignature) {
      return NextResponse.json({ error: "Missing headers" }, { status: 400 });
    }

    const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error("RESEND_WEBHOOK_SECRET not configured");
      return NextResponse.json({ error: "Not configured" }, { status: 500 });
    }

    // Verify signature
    let event: WebhookEventPayload;
    try {
      event = getResend().webhooks.verify({
        payload: rawBody,
        headers: {
          id: svixId,
          timestamp: svixTimestamp,
          signature: svixSignature,
        },
        webhookSecret,
      });
    } catch {
      console.error("Webhook signature verification failed");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    // Only process email events we care about
    const handled = [
      "email.delivered",
      "email.opened",
      "email.clicked",
      "email.bounced",
      "email.failed",
      "email.complained",
    ];
    if (!handled.includes(event.type)) {
      return NextResponse.json({ received: true });
    }

    // Safe to cast — we've filtered to email.* events above
    const data = event.data as unknown as Record<string, unknown>;
    const emailId = data.email_id as string | undefined;
    if (!emailId) {
      return NextResponse.json({ received: true });
    }

    const supabase = createAdminClient();

    // Look up communication by resend_message_id
    const { data: comm } = await supabase
      .from("candidate_communications")
      .select("id, status")
      .eq("resend_message_id", emailId)
      .single();

    if (!comm) {
      return NextResponse.json({ received: true });
    }

    // Build event metadata
    const shortType = event.type.replace("email.", "");
    let metadata: Record<string, unknown> = {};

    if (event.type === "email.clicked") {
      const click = data.click as Record<string, unknown> | undefined;
      if (click) {
        metadata = {
          link: click.link,
          ip_address: click.ipAddress,
          user_agent: click.userAgent,
        };
      }
    } else if (event.type === "email.bounced") {
      const bounce = data.bounce as Record<string, unknown> | undefined;
      if (bounce) {
        metadata = {
          message: bounce.message,
          type: bounce.type,
          sub_type: bounce.subType,
        };
      }
    } else if (event.type === "email.failed") {
      metadata = { reason: data.reason };
    }

    // Insert event record
    await supabase.from("communication_events").insert({
      communication_id: comm.id,
      event_type: shortType,
      metadata,
      occurred_at: event.created_at,
    });

    // Update communication status (only upgrade)
    const newStatus = EVENT_TO_STATUS[event.type];
    if (newStatus) {
      const currentPriority = STATUS_PRIORITY[comm.status] ?? 0;
      const newPriority = STATUS_PRIORITY[newStatus] ?? 0;

      if (newPriority > currentPriority) {
        await supabase
          .from("candidate_communications")
          .update({ status: newStatus })
          .eq("id", comm.id);
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Webhook error:", err);
    // Return 200 to prevent Resend retries on unexpected errors
    return NextResponse.json({ received: true });
  }
}
