"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAuth } from "@/lib/auth-context";
import { createClient } from "@/lib/supabase/client";
import type { AppNotification } from "@/lib/types";
import { cn } from "@/lib/utils";

const supabase = createClient();

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function entityPath(entityType: string, entityId: string): string {
  return entityType === "candidate"
    ? `/candidates/${entityId}`
    : `/jrs/${entityId}`;
}

export function NotificationBell() {
  const user = useAuth();
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);

  // Fetch unread count
  const fetchCount = useCallback(async () => {
    const { count } = await supabase
      .from("notifications")
      .select("*", { head: true, count: "exact" })
      .eq("recipient_id", user.id)
      .eq("read", false);
    setUnreadCount(count ?? 0);
  }, [user.id]);

  // Poll unread count every 30s
  useEffect(() => {
    fetchCount();
    const interval = setInterval(fetchCount, 30000);
    return () => clearInterval(interval);
  }, [fetchCount]);

  // Fetch full list when popover opens
  const fetchNotifications = async () => {
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("recipient_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (!data) return;

    // Resolve actor names and entity names
    const enriched = await enrichNotifications(data as AppNotification[]);
    setNotifications(enriched);
    setLoaded(true);
  };

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen && !loaded) {
      fetchNotifications();
    }
  };

  const handleClick = async (n: AppNotification) => {
    // Mark as read
    if (!n.read) {
      await supabase.from("notifications").update({ read: true }).eq("id", n.id);
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, read: true } : item))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setOpen(false);
    router.push(entityPath(n.entity_type, n.entity_id));
  };

  const markAllRead = async () => {
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("recipient_id", user.id)
      .eq("read", false);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="relative h-8 w-8 p-0">
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" side="right" sideOffset={8} className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <h4 className="text-sm font-medium">Notifications</h4>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
            >
              <CheckCheck className="h-3 w-3" />
              Mark all read
            </button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto">
          {!loaded ? (
            <p className="text-sm text-muted-foreground text-center py-6">Loading...</p>
          ) : notifications.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No notifications</p>
          ) : (
            notifications.map((n) => {
              const actorName =
                n.actor?.full_name || n.actor?.email?.split("@")[0] || "Someone";
              const entityLabel =
                n.entity_type === "candidate" ? "candidate" : "requisition";
              const entityName = n.entity_name || entityLabel;

              return (
                <button
                  key={n.id}
                  onClick={() => handleClick(n)}
                  className={cn(
                    "flex w-full gap-2.5 px-3 py-2.5 text-left hover:bg-muted/50 transition-colors border-b border-border/50 last:border-0",
                    !n.read && "bg-primary/5"
                  )}
                >
                  {!n.read && (
                    <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                  )}
                  <div className={cn("flex-1 min-w-0", n.read && "ml-[18px]")}>
                    <p className="text-xs leading-relaxed">
                      <span className="font-medium">{actorName}</span>
                      {" commented on "}
                      <span className="font-medium">{entityName}</span>
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {formatRelativeTime(n.created_at)}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Batch-resolve actor + entity names for a list of notifications */
async function enrichNotifications(
  notifications: AppNotification[]
): Promise<AppNotification[]> {
  if (notifications.length === 0) return notifications;

  // Resolve actor names
  const actorIds = [...new Set(notifications.map((n) => n.actor_id))];
  const actorMap = new Map<string, { full_name: string | null; email: string | null }>();
  if (actorIds.length > 0) {
    const { data } = await supabase
      .from("profiles")
      .select("id, display_name")
      .in("id", actorIds);
    data?.forEach((p: any) => actorMap.set(p.id, { full_name: p.display_name, email: null }));
  }

  // Resolve entity names
  const candidateIds = [...new Set(notifications.filter((n) => n.entity_type === "candidate").map((n) => n.entity_id))];
  const jrIds = [...new Set(notifications.filter((n) => n.entity_type === "job_requisition").map((n) => n.entity_id))];
  const entityMap = new Map<string, string>();

  if (candidateIds.length > 0) {
    const { data } = await supabase
      .from("candidates")
      .select("id, full_name")
      .in("id", candidateIds);
    data?.forEach((c) => entityMap.set(c.id, c.full_name || "Unnamed candidate"));
  }

  if (jrIds.length > 0) {
    const { data } = await supabase
      .from("job_requisitions")
      .select("id, jr_number")
      .in("id", jrIds);
    data?.forEach((j) => entityMap.set(j.id, j.jr_number || "Unnamed JR"));
  }

  return notifications.map((n) => ({
    ...n,
    actor: actorMap.get(n.actor_id) ?? null,
    entity_name: entityMap.get(n.entity_id) ?? undefined,
  }));
}
