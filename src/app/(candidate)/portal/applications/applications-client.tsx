"use client";

import { useState } from "react";
import { PageTransition } from "@/components/page-transition";
import {
  FileText,
  Mail,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
} from "lucide-react";

interface Application {
  id: string;
  position_name: string | null;
  status: string | null;
  applied_at: string | null;
  status_changed_at: string | null;
  job_requisition_id: string | null;
  created_at: string;
}

interface Communication {
  id: string;
  subject: string;
  status: string;
  sent_at: string | null;
  recipient_email: string;
}

interface Props {
  applications: Application[];
  communications: Communication[];
}

const STATUS_ICONS: Record<string, typeof CheckCircle> = {
  New: AlertCircle,
  Applied: Clock,
  Interview: Clock,
  Selected: CheckCircle,
  Rejected: XCircle,
  Offered: CheckCircle,
};

const STATUS_COLORS: Record<string, string> = {
  New: "text-blue-600 bg-blue-50 dark:bg-blue-900/20",
  Applied: "text-amber-600 bg-amber-50 dark:bg-amber-900/20",
  Interview: "text-purple-600 bg-purple-50 dark:bg-purple-900/20",
  Selected: "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20",
  Rejected: "text-red-600 bg-red-50 dark:bg-red-900/20",
  Offered: "text-emerald-700 bg-emerald-50 dark:bg-emerald-900/20",
};

function formatDate(date: string | null): string {
  if (!date) return "\u2014";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function ApplicationsClient({ applications, communications }: Props) {
  const [tab, setTab] = useState<"applications" | "messages">("applications");

  return (
    <PageTransition>
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-xl font-semibold text-foreground mb-2">
        My Applications
      </h1>
      <p className="text-sm text-muted-foreground mb-6">
        Track your application progress and communications.
      </p>

      {/* Tabs */}
      <div className="flex gap-1 rounded-md border border-border p-0.5 w-fit mb-6">
        <button
          onClick={() => setTab("applications")}
          className={`px-3 py-1.5 text-xs font-medium rounded transition-colors flex items-center gap-1.5 ${
            tab === "applications"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileText className="h-3.5 w-3.5" /> Applications (
          {applications.length})
        </button>
        <button
          onClick={() => setTab("messages")}
          className={`px-3 py-1.5 text-xs font-medium rounded transition-colors flex items-center gap-1.5 ${
            tab === "messages"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Mail className="h-3.5 w-3.5" /> Messages ({communications.length})
        </button>
      </div>

      {/* Applications Tab */}
      {tab === "applications" && (
        <>
          {applications.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-12 text-center">
              <FileText className="h-8 w-8 mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-sm text-muted-foreground">
                No applications yet
              </p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                Apply to jobs from the Job Matches page
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => {
                const status = app.status || "New";
                const StatusIcon = STATUS_ICONS[status] || AlertCircle;
                const statusColor =
                  STATUS_COLORS[status] || STATUS_COLORS.New;

                return (
                  <div
                    key={app.id}
                    className="rounded-lg border border-border bg-card p-4"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {app.position_name || "Position not specified"}
                        </p>
                        <div className="flex gap-3 text-xs text-muted-foreground mt-1">
                          <span>
                            Applied{" "}
                            {formatDate(app.applied_at || app.created_at)}
                          </span>
                          {app.status_changed_at && (
                            <span>
                              Updated {formatDate(app.status_changed_at)}
                            </span>
                          )}
                        </div>
                      </div>
                      <span
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${statusColor}`}
                      >
                        <StatusIcon className="h-3.5 w-3.5" />
                        {status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Messages Tab */}
      {tab === "messages" && (
        <>
          {communications.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-12 text-center">
              <Mail className="h-8 w-8 mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-sm text-muted-foreground">No messages yet</p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                You&apos;ll see recruiter communications here
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {communications.map((comm) => {
                const statusDot =
                  comm.status === "delivered" || comm.status === "opened"
                    ? "bg-emerald-500"
                    : comm.status === "bounced" || comm.status === "failed"
                      ? "bg-red-500"
                      : "bg-amber-500";

                return (
                  <div
                    key={comm.id}
                    className="rounded-lg border border-border bg-card p-3"
                  >
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-foreground truncate">
                          {comm.subject}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(comm.sent_at)} &middot;{" "}
                          {comm.recipient_email}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
                        <span
                          className={`h-2 w-2 rounded-full ${statusDot}`}
                        />
                        {comm.status}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
    </PageTransition>
  );
}
