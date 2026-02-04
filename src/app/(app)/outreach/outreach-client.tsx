"use client";

import Link from "next/link";
import { Send, FileText, Mail } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CandidateCommunication } from "@/lib/outreach-types";
import { OUTREACH_STATUS_COLORS } from "@/lib/outreach-types";

const STATUS_COLORS: Record<string, string> = {
  sent: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  delivered: "bg-green-500/15 text-green-400 border-green-500/20",
  opened: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  bounced: "bg-red-500/15 text-red-400 border-red-500/20",
  failed: "bg-red-500/15 text-red-400 border-red-500/20",
  draft: "bg-zinc-500/15 text-zinc-400 border-zinc-500/20",
};

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function OutreachClient({
  communications,
  sentThisMonth,
}: {
  communications: CandidateCommunication[];
  sentThisMonth: number;
}) {
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Outreach</h1>
          <p className="text-sm text-muted-foreground">
            Email outreach activity and templates
          </p>
        </div>
        <Button size="sm" variant="outline" asChild>
          <Link href="/outreach/templates">
            <FileText className="mr-1.5 h-3.5 w-3.5" />
            Templates
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Sent This Month
            </CardTitle>
            <Send className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{sentThisMonth}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Emails
            </CardTitle>
            <Mail className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{communications.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Success Rate
            </CardTitle>
            <Mail className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {communications.length > 0
                ? `${Math.round(
                    (communications.filter(
                      (c) => c.status === "sent" || c.status === "delivered" || c.status === "opened"
                    ).length /
                      communications.length) *
                      100
                  )}%`
                : "—"}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Communications Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {communications.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="pb-2 pr-4 font-medium">Date</th>
                    <th className="pb-2 pr-4 font-medium">Candidate</th>
                    <th className="pb-2 pr-4 font-medium">Subject</th>
                    <th className="pb-2 pr-4 font-medium">Status</th>
                    <th className="pb-2 font-medium">Sent By</th>
                  </tr>
                </thead>
                <tbody>
                  {communications.map((c) => (
                    <tr
                      key={c.id}
                      className="border-b border-border/50"
                    >
                      <td className="py-2.5 pr-4 text-muted-foreground whitespace-nowrap">
                        {formatDate(c.sent_at || c.created_at)}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Link
                          href={`/candidates/${c.candidate_id}`}
                          className="hover:underline font-medium"
                        >
                          {c.candidate_name || c.recipient_email}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-4 max-w-[250px] truncate">
                        {c.subject}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${STATUS_COLORS[c.status] || STATUS_COLORS.draft}`}
                        >
                          {c.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-muted-foreground">
                        {c.sender_name || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Send className="mb-3 h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm">No outreach activity yet</p>
              <p className="text-xs mt-1 text-muted-foreground/60">
                Send your first email from a candidate&apos;s detail page
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
