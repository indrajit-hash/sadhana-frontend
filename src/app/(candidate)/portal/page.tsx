import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardClient } from "./dashboard-client";
import type { Insight } from "@/components/insight-card";

export const dynamic = "force-dynamic";

const COMPLETENESS_FIELDS = [
  "full_name",
  "email",
  "phone",
  "city_of_residence",
  "years_experience",
  "tech_stack",
  "resume_url",
  "linkedin_url",
  "highest_qualification",
  "about_self",
  "expected_ctc_lpa",
  "notice_period_days",
] as const;

export default async function PortalPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch candidate record linked to this user
  const { data: candidate } = await supabase
    .from("candidates")
    .select(
      "id, full_name, email, phone, city_of_residence, years_experience, tech_stack, resume_url, linkedin_url, highest_qualification, about_self, expected_ctc_lpa, notice_period_days, general_status, previous_work_exp"
    )
    .eq("user_id", user.id)
    .single();

  // Calculate profile completeness
  const totalFields = COMPLETENESS_FIELDS.length;
  let filledCount = 0;

  if (candidate) {
    for (const field of COMPLETENESS_FIELDS) {
      const value = candidate[field as keyof typeof candidate];
      if (value !== null && value !== undefined && value !== "") {
        filledCount++;
      }
    }
  }

  const completeness = totalFields > 0 ? Math.round((filledCount / totalFields) * 100) : 0;

  // New users (no candidate record at all) → onboarding wizard
  if (!candidate) {
    redirect("/portal/onboarding");
  }

  // Fetch cached career insights
  let insights: Insight[] = [];
  if (candidate) {
    const { data: cachedInsights } = await supabase
      .from("candidate_insights")
      .select("id, insight_type, title, body, cta_label, cta_url, relevance_score")
      .eq("candidate_id", candidate.id)
      .gt("expires_at", new Date().toISOString())
      .is("dismissed_at", null)
      .order("relevance_score", { ascending: false })
      .limit(5);
    insights = (cachedInsights || []) as Insight[];
  }

  return (
    <DashboardClient
      candidate={candidate}
      completeness={completeness}
      filledCount={filledCount}
      totalFields={totalFields}
      insights={insights}
    />
  );
}
