import { createClient } from "@/lib/supabase/server";
import type { CandidateCommunication } from "@/lib/outreach-types";
import { OutreachClient } from "./outreach-client";

export const dynamic = "force-dynamic";

export default async function OutreachPage() {
  const supabase = await createClient();

  // Recent communications (last 100) with candidate name
  const { data: communications } = await supabase
    .from("candidate_communications")
    .select(`
      *,
      candidates!candidate_communications_candidate_id_fkey ( full_name ),
      profiles!candidate_communications_sent_by_fkey ( full_name:display_name )
    `)
    .order("created_at", { ascending: false })
    .limit(100);

  const comms: CandidateCommunication[] = (communications || []).map((c: Record<string, unknown>) => ({
    ...c,
    candidate_name: (c.candidates as { full_name: string | null } | null)?.full_name || null,
    sender_name: (c.profiles as { full_name: string | null } | null)?.full_name || null,
  })) as CandidateCommunication[];

  // Stats: sent this month
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const { count: sentThisMonth } = await supabase
    .from("candidate_communications")
    .select("*", { count: "exact", head: true })
    .gte("created_at", startOfMonth.toISOString())
    .eq("status", "sent");

  return (
    <OutreachClient
      communications={comms}
      sentThisMonth={sentThisMonth || 0}
    />
  );
}
