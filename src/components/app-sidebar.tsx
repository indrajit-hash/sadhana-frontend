"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { LayoutDashboard, Users, Briefcase, BarChart3, Send, Shield, ChevronLeft, ChevronRight, ChevronDown, LogOut } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationBell } from "@/components/notification-bell";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { AuthUser } from "@/lib/auth-context";
import type { SavedCandidateList } from "@/lib/types";
import { filtersToSearchParams } from "@/lib/useUrlFilters";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, shortcut: "0" },
  { href: "/candidates", label: "Candidates", icon: Users, shortcut: "1" },
  { href: "/jrs", label: "Requisitions", icon: Briefcase, shortcut: "2" },
  { href: "/analytics", label: "Analytics", icon: BarChart3, shortcut: "3" },
  { href: "/outreach", label: "Outreach", icon: Send, shortcut: "4" },
  { href: "/admin", label: "Admin", icon: Shield, shortcut: "5" },
];

export function AppSidebar({ user, savedLists }: { user: AuthUser; savedLists: Pick<SavedCandidateList, "id" | "name" | "filters">[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [listsExpanded, setListsExpanded] = useState(false);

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
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          "flex h-screen flex-col border-r border-sidebar-border bg-sidebar transition-all duration-200",
          collapsed ? "w-14" : "w-52"
        )}
      >
        {/* Logo */}
        <div className="flex h-14 items-center border-b border-sidebar-border px-3">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <Image
              src="/logoairful.png"
              alt="Airful"
              width={32}
              height={32}
              className="shrink-0 rounded-lg"
            />
            {!collapsed && (
              <span className="text-sm font-semibold tracking-tight text-sidebar-accent-foreground">
                Sadhana
              </span>
            )}
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex flex-1 flex-col gap-1 p-2">
          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            const isCandidates = item.href === "/candidates";
            const hasSavedLists = isCandidates && savedLists.length > 0;

            if (collapsed) {
              const collapsedLink = (
                <Link
                  href={item.href}
                  className={cn(
                    "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                </Link>
              );
              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>{collapsedLink}</TooltipTrigger>
                  <TooltipContent side="right" sideOffset={8}>
                    {item.label}{" "}
                    <kbd className="ml-1">{item.shortcut}</kbd>
                  </TooltipContent>
                </Tooltip>
              );
            }

            return (
              <div key={item.href}>
                <div className="flex items-center">
                  <Link
                    href={item.href}
                    className={cn(
                      "flex h-9 flex-1 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors",
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1">{item.label}</span>
                    <kbd>{item.shortcut}</kbd>
                  </Link>
                  {hasSavedLists && (
                    <button
                      onClick={() => setListsExpanded(!listsExpanded)}
                      className="flex h-9 w-7 items-center justify-center rounded-md text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors"
                    >
                      <ChevronDown
                        className={cn(
                          "h-3 w-3 transition-transform",
                          listsExpanded && "rotate-180"
                        )}
                      />
                    </button>
                  )}
                </div>
                {hasSavedLists && listsExpanded && (
                  <div className="ml-5 mt-0.5 flex flex-col gap-0.5 border-l border-sidebar-border pl-2 max-h-40 overflow-y-auto">
                    {savedLists.map((list) => {
                      const search = filtersToSearchParams(list.filters);
                      const listHref = "/candidates" + (search ? "?" + search : "");
                      const isListActive = pathname === "/candidates" && searchParams.toString() === search;
                      return (
                        <Link
                          key={list.id}
                          href={listHref}
                          className={cn(
                            "flex h-7 items-center rounded-md px-2 text-xs transition-colors truncate",
                            isListActive
                              ? "text-sidebar-accent-foreground bg-sidebar-accent/60"
                              : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/30"
                          )}
                        >
                          {list.name}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* User + Collapse */}
        <div className="border-t border-sidebar-border p-2 space-y-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors",
                  collapsed && "justify-center px-0"
                )}
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                  {initials}
                </div>
                {!collapsed && (
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-xs font-medium text-sidebar-accent-foreground truncate">
                      {user.displayName}
                    </p>
                    <p className="text-[10px] text-sidebar-foreground truncate">
                      {user.email}
                    </p>
                  </div>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="right" className="w-48">
              <div className="px-2 py-1.5">
                <p className="text-sm font-medium">{user.displayName}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
                <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-primary/70">
                  {user.role}
                </p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className={cn("flex items-center", collapsed ? "justify-center" : "justify-center gap-1")}>
            <NotificationBell />
            {!collapsed && <ThemeToggle />}
          </div>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCollapsed(!collapsed)}
                className="h-8 w-full justify-center text-sidebar-foreground hover:bg-sidebar-accent/50"
              >
                {collapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {collapsed ? "Expand" : "Collapse"} sidebar
            </TooltipContent>
          </Tooltip>
        </div>
      </aside>
    </TooltipProvider>
  );
}
