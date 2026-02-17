/**
 * Backfill closure_date for candidates that have a closed/offer status but no closure_date.
 * Uses updated_at as a proxy for when the status change happened.
 *
 * Run once:  npx tsx scripts/backfill-closure-dates.ts
 */

import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { resolve } from "path";

config({ path: resolve(__dirname, "../.env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Same statuses that analytics counts as "conversions"
const CLOSED_STATUSES = [
  // offer
  "Offer Letter released",
  "Notice Period",
  "Serving Notice period",
  "Ready for Onboarding",
  // closed
  "Onboarded",
  "Successfully Onboarded",
  "Drop out post offer",
  "Drop out in final interview",
  "Withdrew Application",
  "Got another offer",
];

async function backfill() {
  // First, count how many are affected
  const { count, error: countErr } = await supabase
    .from("candidates")
    .select("id", { count: "exact", head: true })
    .in("general_status", CLOSED_STATUSES)
    .is("closure_date", null);

  if (countErr) {
    console.error("Count query failed:", countErr.message);
    process.exit(1);
  }

  console.log(`Found ${count} candidates with closed/offer status but no closure_date\n`);

  if (count === 0) {
    console.log("Nothing to backfill.");
    return;
  }

  // Fetch them
  const { data: candidates, error: fetchErr } = await supabase
    .from("candidates")
    .select("id, general_status, updated_at, source_modified_at, date_of_joining")
    .in("general_status", CLOSED_STATUSES)
    .is("closure_date", null)
    .limit(5000);

  if (fetchErr || !candidates) {
    console.error("Fetch failed:", fetchErr?.message);
    process.exit(1);
  }

  let updated = 0;
  let failed = 0;

  for (const c of candidates) {
    // Best proxy: date_of_joining > source_modified_at > updated_at > today
    const closureDate =
      c.date_of_joining?.slice(0, 10) ||
      c.source_modified_at?.slice(0, 10) ||
      c.updated_at?.slice(0, 10) ||
      new Date().toISOString().slice(0, 10);

    const { error } = await supabase
      .from("candidates")
      .update({ closure_date: closureDate })
      .eq("id", c.id);

    if (error) {
      console.error(`  FAILED ${c.id}: ${error.message}`);
      failed++;
    } else {
      updated++;
    }
  }

  console.log(`\nDone: ${updated} updated, ${failed} failed`);
}

backfill().catch(console.error);
