import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { resolve } from "path";

config({ path: resolve(__dirname, "../.env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function setPassword() {
  const email = "mdsamim@airful.io";
  const newPassword = "Airful2026!";
  
  // Get user
  const { data: authData } = await supabase.auth.admin.listUsers();
  const authUser = authData?.users?.find((u) => u.email === email);
  
  if (!authUser) {
    console.log("User not found");
    return;
  }
  
  // Update password
  const { data, error } = await supabase.auth.admin.updateUserById(
    authUser.id,
    { password: newPassword }
  );
  
  if (error) {
    console.error("Error:", error.message);
    return;
  }
  
  console.log("✅ Password set successfully!");
  console.log("\nLogin credentials:");
  console.log(`  Email: ${email}`);
  console.log(`  Password: ${newPassword}`);
}

setPassword().catch(console.error);
