import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { insightId } = await request.json();
  if (!insightId) {
    return NextResponse.json({ error: "Missing insightId" }, { status: 400 });
  }

  // Only dismiss insights belonging to the authenticated user's candidate record
  const { data: candidate } = await supabase
    .from("candidates")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!candidate) {
    return NextResponse.json({ error: "No candidate" }, { status: 404 });
  }

  const { error } = await supabase
    .from("candidate_insights")
    .update({ dismissed_at: new Date().toISOString() })
    .eq("id", insightId)
    .eq("candidate_id", candidate.id);

  if (error) {
    return NextResponse.json({ error: "Failed to dismiss" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
