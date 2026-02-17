import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { scoreCandidate } from "@/lib/match-scoring";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { candidateId, jobRequisitionId, organizationId, scoredBy } = body;

    if (!candidateId || !jobRequisitionId || !organizationId) {
      return NextResponse.json(
        { error: "Missing required fields: candidateId, jobRequisitionId, organizationId" },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const result = await scoreCandidate(
      supabase,
      candidateId,
      jobRequisitionId,
      organizationId,
      scoredBy
    );

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json(result);
  } catch (err: unknown) {
    console.error("Match score error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal error" },
      { status: 500 }
    );
  }
}
