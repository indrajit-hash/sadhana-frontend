import { redirect } from "next/navigation";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { CandidateSidebar } from "@/components/candidate-sidebar";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme-context";
import { createClient } from "@/lib/supabase/server";
import "../(app)/dashboard.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default async function CandidateLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch profile to verify role
  const { data: profile } = await supabase
    .from("profiles")
    .select("organization_id, role")
    .eq("id", user.id)
    .single();

  // If role is NOT "candidate", redirect to recruiter dashboard
  if (profile?.role !== "candidate") {
    redirect("/dashboard");
  }

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "User";

  const authUser = {
    id: user.id,
    email: user.email || "",
    displayName,
    organizationId: profile?.organization_id || null,
    role: profile?.role || "candidate",
  };

  return (
    <ThemeProvider>
      <AuthProvider user={authUser}>
        <div className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased flex h-screen overflow-hidden`}>
          <CandidateSidebar />
          <main className="flex-1 overflow-auto">{children}</main>
          <Toaster position="bottom-right" />
        </div>
      </AuthProvider>
    </ThemeProvider>
  );
}
