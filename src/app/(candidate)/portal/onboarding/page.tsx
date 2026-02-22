import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OnboardingClient from "./onboarding-client";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch existing candidate record (may be partial or null)
  const { data: candidate } = await supabase
    .from("candidates")
    .select(
      "id, full_name, email, phone, city_of_residence, years_experience, highest_qualification, expected_ctc_lpa, notice_period_days, tech_stack, about_self, resume_url, linkedin_url"
    )
    .eq("user_id", user.id)
    .single();

  return (
    <OnboardingClient
      candidate={candidate}
      userId={user.id}
      userEmail={user.email ?? ""}
    />
  );
}
