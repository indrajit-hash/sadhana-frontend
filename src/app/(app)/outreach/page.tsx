import { createClient } from "@/lib/supabase/server";
import type { CandidateCommunication, OutreachStats } from "@/lib/outreach-types";
import { OutreachClient } from "./outreach-client";

export const dynamic = "force-dynamic";

export default async function OutreachPage() {
  const supabase = await createClient();

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const monthStart = startOfMonth.toISOString();

  // Parallel queries: comms list + all stats
  const [
    commsRes,
    sentMonthRes,
    totalSentRes,
    deliveredRes,
    bouncedRes,
    clickedRes,
  ] = await Promise.all([
    supabase
      .from("candidate_communications")
      .select(`
        *,
        candidates!candidate_communications_candidate_id_fkey ( full_name ),
        profiles!candidate_communications_sent_by_fkey ( full_name:display_name )
      `)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("candidate_communications")
      .select("*", { count: "exact", head: true })
      .gte("created_at", monthStart)
      .in("status", ["sent", "delivered", "opened"]),
    supabase
      .from("candidate_communications")
      .select("*", { count: "exact", head: true })
      .in("status", ["sent", "delivered", "opened"]),
    supabase
      .from("candidate_communications")
      .select("*", { count: "exact", head: true })
      .in("status", ["delivered", "opened"]),
    supabase
      .from("candidate_communications")
      .select("*", { count: "exact", head: true })
      .eq("status", "bounced"),
    supabase
      .from("communication_events")
      .select("*", { count: "exact", head: true })
      .eq("event_type", "clicked"),
  ]);

  const comms: CandidateCommunication[] = (commsRes.data || []).map(
    (c: Record<string, unknown>) => ({
      ...c,
      candidate_name:
        (c.candidates as { full_name: string | null } | null)?.full_name || null,
      sender_name:
        (c.profiles as { full_name: string | null } | null)?.full_name || null,
    })
  ) as CandidateCommunication[];

  const stats: OutreachStats = {
    sentThisMonth: sentMonthRes.count || 0,
    totalSent: totalSentRes.count || 0,
    delivered: deliveredRes.count || 0,
    opened: 0,
    clicked: clickedRes.count || 0,
    bounced: bouncedRes.count || 0,
  };

  return <OutreachClient communications={comms} stats={stats} />;
}
