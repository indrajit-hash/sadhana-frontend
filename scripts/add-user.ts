/**
 * Add a single user to Supabase Auth + profiles table.
 *
 * Run: npx tsx scripts/add-user.ts
 *
 * Prerequisites:
 * - SUPABASE_SERVICE_ROLE_KEY in .env.local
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
// User to create
// ────────────────────────────────────────────────
const NEW_USER = {
  email: "mdsamim@airful.io",
  displayName: "MD Samim",
  role: "recruiter" as const,
};

const TEMP_PASSWORD = "ChangeMe2026!";

async function addUser() {
  console.log(`Adding user: ${NEW_USER.email}\n`);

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

  // Check if auth user already exists
  const { data: existing } = await supabase.auth.admin.listUsers();
  const existingUser = existing?.users?.find((u) => u.email === NEW_USER.email);

  let userId: string;

  if (existingUser) {
    console.log(`Auth user exists (${existingUser.id})`);
    userId = existingUser.id;
  } else {
    // Create auth user
    const { data: created, error: createErr } =
      await supabase.auth.admin.createUser({
        email: NEW_USER.email,
        password: TEMP_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: NEW_USER.displayName },
      });

    if (createErr || !created.user) {
      console.error(`FAILED to create auth user: ${createErr?.message}`);
      process.exit(1);
    }
    userId = created.user.id;
    console.log(`Created auth user (${userId})`);
  }

  // Check if profile exists
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", userId)
    .single();

  if (existingProfile) {
    console.log(`Profile already exists (role: ${existingProfile.role})`);
  } else {
    // Find matching team_member
    const { data: teamMember } = await supabase
      .from("team_members")
      .select("id")
      .eq("work_email", NEW_USER.email)
      .single();

    // Create profile
    const { error: profileErr } = await supabase.from("profiles").insert({
      id: userId,
      organization_id: org.id,
      team_member_id: teamMember?.id || null,
      role: NEW_USER.role,
      user_type: "internal",
      display_name: NEW_USER.displayName,
    });

    if (profileErr) {
      console.error(`FAILED to create profile: ${profileErr.message}`);
      process.exit(1);
    } else {
      console.log(`Profile created (role: ${NEW_USER.role})`);
    }
  }

  // Generate password reset link
  const { data: linkData, error: linkErr } =
    await supabase.auth.admin.generateLink({
      type: "recovery",
      email: NEW_USER.email,
    });

  if (linkErr) {
    console.log(`Could not generate reset link: ${linkErr.message}`);
  } else {
    console.log(`Reset link: ${linkData.properties?.action_link}`);
  }

  console.log("\n✅ Done!");
  console.log(`Email: ${NEW_USER.email}`);
  console.log(`Temp password: ${TEMP_PASSWORD}`);
  console.log(`Role: ${NEW_USER.role}`);
}

addUser().catch(console.error);
