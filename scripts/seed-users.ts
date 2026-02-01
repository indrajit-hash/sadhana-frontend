/**
 * Seed initial users into Supabase Auth + profiles table.
 *
 * Run once:  npx tsx scripts/seed-users.ts
 *
 * Prerequisites:
 * - SUPABASE_SERVICE_ROLE_KEY in .env.local
 * - profiles table must exist (run Deploy 4 migration A first)
 * - organizations and team_members tables populated
 */

import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { resolve } from "path";

config({ path: resolve(__dirname, "../.env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ────────────────────────────────────────────────
// Add your team members here.
// The email MUST match work_email in the team_members table.
// ────────────────────────────────────────────────
const USERS = [
  { email: "avi@airful.io", displayName: "Avi", role: "owner" as const },
  { email: "neal@airful.io", displayName: "Neal", role: "admin" as const },
  { email: "subhro@airful.io", displayName: "Subhro", role: "admin" as const },
  { email: "chandana@airful.io", displayName: "Chandana", role: "member" as const },
  { email: "rohit@airful.io", displayName: "Rohit", role: "member" as const },
  { email: "ayush@airful.io", displayName: "Ayush", role: "member" as const },
  { email: "maya@airful.io", displayName: "Maya", role: "member" as const },
  { email: "gargi@airful.io", displayName: "Gargi", role: "member" as const },
  { email: "shehba@airful.io", displayName: "Shehba", role: "member" as const },
  { email: "swati@airful.io", displayName: "Swati", role: "member" as const },
  { email: "abdul@airful.io", displayName: "Abdul", role: "member" as const },
  { email: "indrajit@airful.io", displayName: "Indrajit", role: "member" as const },
  { email: "craig@airful.io", displayName: "Craig", role: "member" as const },
];

const TEMP_PASSWORD = "ChangeMe2026!";

async function seed() {
  console.log(`Seeding ${USERS.length} users...\n`);

  // Get the organization
  const { data: org, error: orgErr } = await supabase
    .from("organizations")
    .select("id, name")
    .limit(1)
    .single();

  if (orgErr || !org) {
    console.error("No organization found:", orgErr?.message);
    process.exit(1);
  }
  console.log(`Organization: ${org.name} (${org.id})\n`);

  for (const user of USERS) {
    console.log(`── ${user.email}`);

    // Check if auth user already exists
    const { data: existing } = await supabase.auth.admin.listUsers();
    const existingUser = existing?.users?.find((u) => u.email === user.email);

    let userId: string;

    if (existingUser) {
      console.log(`   Auth user exists (${existingUser.id})`);
      userId = existingUser.id;
    } else {
      // Create auth user
      const { data: created, error: createErr } =
        await supabase.auth.admin.createUser({
          email: user.email,
          password: TEMP_PASSWORD,
          email_confirm: true,
          user_metadata: { full_name: user.displayName },
        });

      if (createErr || !created.user) {
        console.error(`   FAILED to create auth user: ${createErr?.message}`);
        continue;
      }
      userId = created.user.id;
      console.log(`   Created auth user (${userId})`);
    }

    // Check if profile exists
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", userId)
      .single();

    if (existingProfile) {
      console.log("   Profile already exists");
    } else {
      // Find matching team_member
      const { data: teamMember } = await supabase
        .from("team_members")
        .select("id")
        .eq("work_email", user.email)
        .single();

      // Create profile
      const { error: profileErr } = await supabase.from("profiles").insert({
        id: userId,
        organization_id: org.id,
        team_member_id: teamMember?.id || null,
        role: user.role,
        user_type: "internal",
        display_name: user.displayName,
      });

      if (profileErr) {
        console.error(`   FAILED to create profile: ${profileErr.message}`);
      } else {
        console.log(`   Profile created (role: ${user.role})`);
      }
    }

    // Generate password reset link
    const { data: linkData, error: linkErr } =
      await supabase.auth.admin.generateLink({
        type: "recovery",
        email: user.email,
      });

    if (linkErr) {
      console.log(`   Could not generate reset link: ${linkErr.message}`);
    } else {
      console.log(`   Reset link: ${linkData.properties?.action_link}`);
    }

    console.log("");
  }

  console.log("Done! Users can sign in with the temp password or use their reset link.");
  console.log(`Temp password: ${TEMP_PASSWORD}`);
}

seed().catch(console.error);
