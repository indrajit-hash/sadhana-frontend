import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { resolve } from "path";

config({ path: resolve(__dirname, "../.env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function verifyUser() {
  const email = "mdsamim@airful.io";
  
  // Get auth user
  const { data: authData } = await supabase.auth.admin.listUsers();
  const authUser = authData?.users?.find((u) => u.email === email);
  
  if (!authUser) {
    console.log("User not found in auth");
    return;
  }
  
  console.log("Auth User:");
  console.log(`  ID: ${authUser.id}`);
  console.log(`  Email: ${authUser.email}`);
  console.log(`  Created: ${authUser.created_at}`);
  
  // Get profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("*, organizations(name)")
    .eq("id", authUser.id)
    .single();
  
  if (profile) {
    console.log("\nProfile:");
    console.log(`  Role: ${profile.role}`);
    console.log(`  User Type: ${profile.user_type}`);
    console.log(`  Display Name: ${profile.display_name}`);
    console.log(`  Organization: ${profile.organizations?.name}`);
    console.log(`  Team Member ID: ${profile.team_member_id}`);
  } else {
    console.log("\nNo profile found");
  }
}

verifyUser().catch(console.error);
