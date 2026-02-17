import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ApplicationsClient } from "./applications-client";

export const dynamic = "force-dynamic";

export default async function ApplicationsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/portal/applications");

  const { data: candidate } = await supabase
    .from("candidates")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!candidate) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <h1 className="text-xl font-semibold text-foreground mb-2">
          My Applications
        </h1>
        <div className="rounded-lg border border-dashed border-border p-12 text-center">
          <p className="text-sm text-muted-foreground">
            Complete your profile to track applications.
          </p>
        </div>
      </div>
    );
  }

  // Fetch applications
  const { data: applications } = await supabase
    .from("candidate_applications")
    .select(
      "id, position_name, status, applied_at, status_changed_at, job_requisition_id, created_at"
    )
    .eq("candidate_id", candidate.id)
    .order("created_at", { ascending: false })
    .limit(50);

  // Fetch communications
  const { data: communications } = await supabase
    .from("candidate_communications")
    .select("id, subject, status, sent_at, recipient_email")
    .eq("candidate_id", candidate.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <ApplicationsClient
      applications={applications || []}
      communications={communications || []}
    />
  );
}
