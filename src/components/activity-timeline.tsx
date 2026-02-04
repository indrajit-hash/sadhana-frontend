"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, UserPlus, RefreshCw, FileText, MessageSquare, Upload, Clock, Send, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export interface ActivityLogEntry {
  id: string;
  entity_type: "candidate" | "job_requisition";
  entity_id: string;
  event_type: "created" | "status_changed" | "field_changed" | "interview_added" | "interview_updated" | "resume_uploaded" | "email_sent" | "ai_matched";
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  actor_id: string | null;
  created_at: string;
  actor?: {
    full_name: string | null;
    email: string | null;
  } | null;
}

interface ActivityTimelineProps {
  activities: ActivityLogEntry[];
  entityType: "candidate" | "job_requisition";
  className?: string;
}

const EVENT_ICONS: Record<ActivityLogEntry["event_type"], React.ElementType> = {
  created: UserPlus,
  status_changed: RefreshCw,
  field_changed: FileText,
  interview_added: MessageSquare,
  interview_updated: MessageSquare,
  resume_uploaded: Upload,
  email_sent: Send,
  ai_matched: Sparkles,
};

const EVENT_COLORS: Record<ActivityLogEntry["event_type"], string> = {
  created: "text-green-400",
  status_changed: "text-blue-400",
  field_changed: "text-muted-foreground",
  interview_added: "text-purple-400",
  interview_updated: "text-purple-400",
  resume_uploaded: "text-amber-400",
  email_sent: "text-teal-400",
  ai_matched: "text-indigo-400",
};

const FIELD_LABELS: Record<string, string> = {
  general_status: "Status",
  sourcer_id: "Sourcer",
  suitable_for_jr: "Tagged JR",
  resume_url: "Resume",
  jr_status: "Status",
  client_id: "Client",
  end_user_client_id: "End Client",
  jr_lead_id: "JR Lead",
  priority: "Priority",
  published_on_website: "Published",
  actual_closure_date: "Closure Date",
};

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

function formatTimeBetween(ms: number): string {
  const mins = Math.floor(ms / 60000);
  const hours = Math.floor(ms / 3600000);
  const days = Math.floor(ms / 86400000);

  if (mins < 60) return `${mins}m`;
  if (hours < 24) return `${hours}h`;
  return `${days}d`;
}

function getEventDescription(activity: ActivityLogEntry, entityType: "candidate" | "job_requisition"): string {
  const entityLabel = entityType === "candidate" ? "Candidate" : "Requisition";

  switch (activity.event_type) {
    case "created":
      return `${entityLabel} created`;
    case "status_changed":
      if (activity.old_value && activity.new_value) {
        return `Status changed from "${activity.old_value}" to "${activity.new_value}"`;
      }
      return `Status changed to "${activity.new_value}"`;
    case "field_changed": {
      const fieldLabel = FIELD_LABELS[activity.field_name || ""] || activity.field_name || "Field";
      if (activity.old_value && activity.new_value) {
        return `${fieldLabel}: "${activity.old_value}" → "${activity.new_value}"`;
      }
      if (activity.new_value) {
        return `${fieldLabel} set to "${activity.new_value}"`;
      }
      return `${fieldLabel} cleared`;
    }
    case "interview_added":
      return `Interview added${activity.new_value ? `: ${activity.new_value}` : ""}`;
    case "interview_updated":
      return `Interview updated${activity.new_value ? `: ${activity.new_value}` : ""}`;
    case "resume_uploaded":
      return "Resume uploaded";
    case "email_sent":
      return `Email sent${activity.new_value ? `: ${activity.new_value}` : ""}`;
    case "ai_matched":
      return `AI match scored${activity.new_value ? `: ${activity.new_value}` : ""}`;
    default:
      return "Activity recorded";
  }
}

function groupByDate(activities: ActivityLogEntry[]): Map<string, ActivityLogEntry[]> {
  const groups = new Map<string, ActivityLogEntry[]>();

  for (const activity of activities) {
    const date = new Date(activity.created_at);
    const key = date.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
    const existing = groups.get(key) || [];
    groups.set(key, [...existing, activity]);
  }

  return groups;
}

export function ActivityTimeline({ activities, entityType, className }: ActivityTimelineProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  if (activities.length === 0) {
    return (
      <div className={className}>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex w-full items-center justify-between py-2 text-left"
        >
          <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Activity ({activities.length})
          </h3>
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
        {isExpanded && (
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground text-center py-2">No activity recorded yet</p>
          </div>
        )}
      </div>
    );
  }

  const groupedActivities = groupByDate(activities);

  return (
    <div className={className}>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex w-full items-center justify-between py-2 text-left"
      >
        <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Activity ({activities.length})
        </h3>
        {isExpanded ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        )}
      </button>

      {isExpanded && (
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="space-y-4">
            {Array.from(groupedActivities.entries()).map(([dateKey, dayActivities]) => (
              <div key={dateKey}>
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mb-2">
                  {dateKey}
                </p>
                <div className="relative pl-4 border-l border-border/50 space-y-3">
                  {dayActivities.map((activity, idx) => {
                    const Icon = EVENT_ICONS[activity.event_type];
                    const iconColor = EVENT_COLORS[activity.event_type];
                    const actorName = activity.actor?.full_name || activity.actor?.email?.split("@")[0] || null;

                    // Calculate time between this event and the previous one
                    const prevActivity = dayActivities[idx + 1];
                    const timeBetween = prevActivity
                      ? new Date(activity.created_at).getTime() - new Date(prevActivity.created_at).getTime()
                      : null;

                    return (
                      <div key={activity.id} className="relative">
                        {/* Timeline dot */}
                        <div className="absolute -left-[calc(1rem+4px)] top-0.5 h-2 w-2 rounded-full bg-border" />

                        {/* Event content */}
                        <div className="flex items-start gap-2">
                          <Icon className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${iconColor}`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs leading-relaxed">
                              {getEventDescription(activity, entityType)}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[10px] text-muted-foreground">
                                {formatRelativeTime(activity.created_at)}
                              </span>
                              {actorName && (
                                <>
                                  <span className="text-[10px] text-muted-foreground">·</span>
                                  <span className="text-[10px] text-muted-foreground">{actorName}</span>
                                </>
                              )}
                              {timeBetween !== null && timeBetween > 60000 && (
                                <Badge variant="outline" className="h-4 text-[9px] px-1.5 py-0 gap-0.5">
                                  <Clock className="h-2 w-2" />
                                  +{formatTimeBetween(timeBetween)}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
