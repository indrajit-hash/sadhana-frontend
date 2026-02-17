import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { AppSidebar } from "@/components/app-sidebar";
import { CommandPalette } from "@/components/command-palette";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme-context";
import { createClient } from "@/lib/supabase/server";
import "./dashboard.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Try to get organization_id from profiles table (once it exists)
  // Fall back to first org in the database for initial rollout
  let organizationId: string | null = null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("organization_id, role")
    .eq("id", user.id)
    .single();

  // Candidates should use the candidate portal, not recruiter dashboard
  if (profile?.role === "candidate") {
    redirect("/portal");
  }

  if (profile?.organization_id) {
    organizationId = profile.organization_id;
  } else {
    // Fallback: single-org setup — get the first organization
    const { data: org } = await supabase
      .from("organizations")
      .select("id")
      .limit(1)
      .single();
    organizationId = org?.id || null;
  }

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "User";

  // Fetch per-user saved candidate lists for sidebar sub-nav
  const { data: savedLists } = await supabase
    .from("saved_candidate_lists")
    .select("id, name, filters")
    .eq("created_by", user.id)
    .order("name");

  const authUser = {
    id: user.id,
    email: user.email || "",
    displayName,
    organizationId,
    role: profile?.role || "recruiter",
  };

  return (
    <ThemeProvider>
      <AuthProvider user={authUser}>
        <div className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased flex h-screen overflow-hidden`}>
          <Suspense fallback={null}>
            <AppSidebar user={authUser} savedLists={savedLists || []} />
          </Suspense>
          <main className="flex-1 overflow-auto">{children}</main>
          <CommandPalette />
          <Toaster position="bottom-right" />
        </div>
      </AuthProvider>
    </ThemeProvider>
  );
}
