"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import {
  LayoutDashboard,
  User,
  Briefcase,
  FileText,
  MessageSquare,
  Wrench,
  LogOut,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth-context";

const NAV_ITEMS = [
  { href: "/portal", label: "Home", icon: LayoutDashboard },
  { href: "/portal/profile", label: "My Profile", icon: User },
  { href: "/portal/jobs", label: "Job Matches", icon: Briefcase },
  { href: "/portal/applications", label: "Applications", icon: FileText },
  { href: "/portal/chat", label: "AI Career Agent", icon: MessageSquare },
  { href: "/portal/tools", label: "Career Tools", icon: Wrench },
];

export function CandidateSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuth();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const initials = user.displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside className="flex h-screen w-52 flex-col border-r border-sidebar-border bg-sidebar">
      {/* Logo */}
      <div className="flex h-14 items-center border-b border-sidebar-border px-3">
        <Link
          href="/portal"
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <Image
            src="/logoairful.png"
            alt="Airful"
            width={32}
            height={32}
            className="shrink-0 rounded-lg"
          />
          <span className="text-sm font-semibold tracking-tight text-sidebar-accent-foreground">
            My Career
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-1 p-2">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/portal" && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="border-t border-sidebar-border p-2 space-y-1">
        <div className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-sidebar-foreground">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
            {initials}
          </div>
          <div className="flex-1 min-w-0 text-left">
            <p className="text-xs font-medium text-sidebar-accent-foreground truncate">
              {user.displayName}
            </p>
            <p className="text-[10px] text-sidebar-foreground truncate">
              {user.email}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-1">
          <ThemeToggle />
        </div>

        <button
          onClick={handleSignOut}
          className="flex h-8 w-full items-center justify-center gap-2 rounded-md text-sm text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
