"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Send, FileText, CheckCircle, MousePointerClick, TriangleAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CandidateCommunication, OutreachStats } from "@/lib/outreach-types";
import { COMM_STATUS_COLORS } from "@/lib/outreach-types";

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function pct(n: number, total: number): string {
  if (total === 0) return "—";
  return `${Math.round((n / total) * 100)}%`;
}

export function OutreachClient({
  communications,
  stats,
}: {
  communications: CandidateCommunication[];
  stats: OutreachStats;
}) {
  return (
    <motion.div
      className="space-y-6 p-6"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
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
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="transition-all duration-200 hover:shadow-md hover:border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Sent This Month
            </CardTitle>
            <Send className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.sentThisMonth}</div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {stats.totalSent} all time
            </p>
          </CardContent>
        </Card>
        <Card className="transition-all duration-200 hover:shadow-md hover:border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Delivery Rate
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {pct(stats.delivered, stats.totalSent)}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {stats.delivered} of {stats.totalSent}
            </p>
          </CardContent>
        </Card>
        <Card className="transition-all duration-200 hover:shadow-md hover:border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Click Rate
            </CardTitle>
            <MousePointerClick className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {pct(stats.clicked, stats.totalSent)}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {stats.clicked} clicks
            </p>
          </CardContent>
        </Card>
        <Card className="transition-all duration-200 hover:shadow-md hover:border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Bounce Rate
            </CardTitle>
            <TriangleAlert className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {pct(stats.bounced, stats.totalSent)}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {stats.bounced} bounced
            </p>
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
                      className="border-b border-border/50 transition-colors hover:bg-muted/50"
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
                          className={`text-[10px] ${COMM_STATUS_COLORS[c.status] || COMM_STATUS_COLORS.draft}`}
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
    </motion.div>
  );
}
