import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { scoreCandidate } from "@/lib/match-scoring";

export const maxDuration = 300;

const BATCH_SIZE = 50;
const DELAY_MS = 1000;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function GET(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();

  // 1. Find candidates with a JR tag
  const { data: candidates, error: candError } = await supabase
    .from("candidates")
    .select("id, organization_id, suitable_for_jr")
    .not("suitable_for_jr", "is", null)
    .neq("suitable_for_jr", "")
    .order("updated_at", { ascending: false })
    .limit(500);

  if (candError) {
    console.error("Failed to fetch candidates:", candError);
    return NextResponse.json({ error: "DB query failed" }, { status: 500 });
  }

  if (!candidates || candidates.length === 0) {
    return NextResponse.json({
      success: true,
      message: "No candidates with JR tags",
      scored: 0,
    });
  }

  // 2. Resolve jr_number strings to UUIDs
  const jrNumbers = [...new Set(candidates.map((c) => c.suitable_for_jr!.trim()))];
  const { data: jrs } = await supabase
    .from("job_requisitions")
    .select("id, jr_number, organization_id")
    .in("jr_number", jrNumbers);

  const jrMap = new Map<string, { id: string; organization_id: string }>();
  for (const jr of jrs || []) {
    if (jr.jr_number) {
      jrMap.set(jr.jr_number, { id: jr.id, organization_id: jr.organization_id });
    }
  }

  // 3. Build candidate-JR pairs
  const pairs: { candidateId: string; jrId: string; orgId: string }[] = [];
  for (const c of candidates) {
    const jrNum = c.suitable_for_jr!.trim();
    const jr = jrMap.get(jrNum);
    if (!jr) continue;
    pairs.push({
      candidateId: c.id,
      jrId: jr.id,
      orgId: c.organization_id || jr.organization_id,
    });
  }

  if (pairs.length === 0) {
    return NextResponse.json({
      success: true,
      message: "No resolvable JR tags",
      scored: 0,
    });
  }

  // 4. Filter out already-scored pairs
  const { data: existingMatches } = await supabase
    .from("ai_match_results")
    .select("candidate_id, job_requisition_id");

  const existingSet = new Set(
    (existingMatches || []).map((m) => `${m.candidate_id}:${m.job_requisition_id}`)
  );

  const unscored = pairs.filter(
    (p) => !existingSet.has(`${p.candidateId}:${p.jrId}`)
  );

  if (unscored.length === 0) {
    return NextResponse.json({
      success: true,
      message: "All tagged candidates already scored",
      scored: 0,
    });
  }

  // 5. Score batch with rate limiting
  const batch = unscored.slice(0, BATCH_SIZE);
  let scored = 0;
  const errors: string[] = [];

  for (let i = 0; i < batch.length; i++) {
    const pair = batch[i];
    try {
      const result = await scoreCandidate(
        supabase,
        pair.candidateId,
        pair.jrId,
        pair.orgId,
        null // auto-scored — no user actor
      );
      if (result.success) {
        scored++;
      } else {
        errors.push(`${pair.candidateId}: ${result.error}`);
      }
    } catch (err) {
      errors.push(
        `${pair.candidateId}: ${err instanceof Error ? err.message : "Unknown"}`
      );
    }
    // Rate limit between calls
    if (i < batch.length - 1) {
      await sleep(DELAY_MS);
    }
  }

  console.log(
    `Auto-score complete: ${scored}/${batch.length} scored, ${unscored.length - batch.length} remaining`
  );

  return NextResponse.json({
    success: true,
    scored,
    batch_size: batch.length,
    remaining: Math.max(0, unscored.length - BATCH_SIZE),
    errors: errors.length > 0 ? errors : undefined,
  });
}
