import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity-log";

export async function POST(request: NextRequest) {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const fromEmail = process.env.RESEND_FROM_EMAIL || "noreply@airful.work";
  try {
    const body = await request.json();
    const {
      candidateId,
      candidateEmail,
      candidateName,
      templateId,
      subject,
      htmlBody,
      organizationId,
      sentBy,
    } = body;

    if (!candidateId || !candidateEmail || !subject || !htmlBody || !organizationId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Send via Resend
    const { data: emailData, error: emailError } = await resend.emails.send({
      from: fromEmail,
      replyTo: "staffing@airful.io",
      to: candidateEmail,
      subject,
      html: htmlBody.replace(/\n/g, "<br>"),
    });

    if (emailError) {
      // Log failed attempt
      const supabase = await createClient();
      await supabase.from("candidate_communications").insert({
        organization_id: organizationId,
        candidate_id: candidateId,
        template_id: templateId || null,
        subject,
        body: htmlBody,
        recipient_email: candidateEmail,
        status: "failed",
        sent_by: sentBy || null,
        sent_at: new Date().toISOString(),
      });

      return NextResponse.json(
        { error: emailError.message },
        { status: 500 }
      );
    }

    const supabase = await createClient();

    // Log communication
    await supabase.from("candidate_communications").insert({
      organization_id: organizationId,
      candidate_id: candidateId,
      template_id: templateId || null,
      subject,
      body: htmlBody,
      recipient_email: candidateEmail,
      status: "sent",
      resend_message_id: emailData?.id || null,
      sent_by: sentBy || null,
      sent_at: new Date().toISOString(),
    });

    // Update candidate outreach status
    await supabase
      .from("candidates")
      .update({ outreach_status: "email_sent" })
      .eq("id", candidateId);

    // Log activity
    await logActivity("candidate", candidateId, "email_sent", {
      organizationId,
      actorId: sentBy,
      newValue: subject,
    });

    return NextResponse.json({
      success: true,
      messageId: emailData?.id,
    });
  } catch (err: unknown) {
    console.error("Outreach send error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal error" },
      { status: 500 }
    );
  }
}
