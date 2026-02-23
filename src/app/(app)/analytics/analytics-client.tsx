"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import {
  Users,
  TrendingUp,
  DollarSign,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

export interface RecruiterMetrics {
  id: string;
  name: string;
  submissions: number;
  conversions: number;
  conversionRate: number;
  revenue: number;
  avgTimeToHireDays: number;
  pipelineBreakdown: Record<string, number>;
  sourceBreakdown: { source: string; count: number; qualified: number }[];
  monthlyTrend: { month: string; submissions: number; closures: number }[];
}

export interface AnalyticsData {
  recruiters: RecruiterMetrics[];
  range: string;
  totals: {
    totalSubmissions: number;
    totalConversions: number;
    totalRevenue: number;
    avgTimeToHire: number;
  };
}

const PIPELINE_COLORS: Record<string, string> = {
  New: "#2dd4bf",
  Screening: "#60a5fa",
  Testing: "#fbbf24",
  Interview: "#a78bfa",
  Offer: "#34d399",
  Closed: "#f472b6",
  Rejected: "#f87171",
};

const tooltipStyle = {
  backgroundColor: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: "8px",
  color: "var(--popover-foreground)",
  fontSize: "12px",
};

function formatINR(value: number): string {
  if (value === 0) return "—";
  if (value >= 1_00_00_000) return `₹${(value / 1_00_00_000).toFixed(1)}Cr`;
  if (value >= 1_00_000) return `₹${(value / 1_00_000).toFixed(1)}L`;
  if (value >= 1_000) return `₹${(value / 1_000).toFixed(0)}K`;
  return `₹${value.toLocaleString("en-IN")}`;
}

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toLocaleString();
}

function formatMonth(yyyymm: string): string {
  const [y, m] = yyyymm.split("-");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[parseInt(m, 10) - 1]} ${y.slice(2)}`;
}

const RANGE_OPTIONS = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "all", label: "All time" },
];

export function AnalyticsClient({ data }: { data: AnalyticsData }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedRecruiterId, setSelectedRecruiterId] = useState<string | null>(null);

  const selectedRecruiter = data.recruiters.find((r) => r.id === selectedRecruiterId);

  const handleRangeChange = (range: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("range", range);
    router.push(`/analytics?${params.toString()}`);
  };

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
          <h1 className="text-lg font-semibold tracking-tight">Recruiter Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Performance metrics across your sourcing team
          </p>
        </div>
        <Select value={data.range} onValueChange={handleRangeChange}>
          <SelectTrigger className="w-[160px] h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RANGE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Submissions"
          value={formatCompact(data.totals.totalSubmissions)}
          subtext={`${data.recruiters.length} active recruiters`}
          icon={<Users className="h-4 w-4" />}
        />
        <KPICard
          title="Total Closures"
          value={formatCompact(data.totals.totalConversions)}
          subtext={
            data.totals.totalSubmissions > 0
              ? `${Math.round((data.totals.totalConversions / data.totals.totalSubmissions) * 100)}% conversion`
              : "No data"
          }
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <KPICard
          title="Total Revenue"
          value={formatINR(data.totals.totalRevenue)}
          subtext={
            data.totals.totalConversions > 0
              ? `${formatINR(data.totals.totalRevenue / data.totals.totalConversions)} per hire`
              : "No closures"
          }
          icon={<DollarSign className="h-4 w-4" />}
        />
        <KPICard
          title="Avg Time-to-Hire"
          value={data.totals.avgTimeToHire > 0 ? `${data.totals.avgTimeToHire}d` : "—"}
          subtext="Created to closure"
          icon={<Clock className="h-4 w-4" />}
        />
      </div>

      {/* Leaderboard */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recruiter Leaderboard</CardTitle>
          <CardDescription>Click a row to see detailed breakdown</CardDescription>
        </CardHeader>
        <CardContent>
          {data.recruiters.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="pb-2 pr-4 font-medium">#</th>
                    <th className="pb-2 pr-4 font-medium">Recruiter</th>
                    <th className="pb-2 pr-4 font-medium text-right">Submissions</th>
                    <th className="pb-2 pr-4 font-medium text-right">Conversions</th>
                    <th className="pb-2 pr-4 font-medium text-right">Conv%</th>
                    <th className="pb-2 pr-4 font-medium text-right">Revenue</th>
                    <th className="pb-2 font-medium text-right">Avg TTH</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recruiters.map((r, idx) => (
                    <tr
                      key={r.id}
                      onClick={() =>
                        setSelectedRecruiterId(
                          selectedRecruiterId === r.id ? null : r.id
                        )
                      }
                      className={`cursor-pointer border-b border-border/50 transition-colors hover:bg-muted/50 ${
                        selectedRecruiterId === r.id ? "bg-muted/50" : ""
                      }`}
                    >
                      <td className="py-2.5 pr-4 text-muted-foreground">{idx + 1}</td>
                      <td className="py-2.5 pr-4 font-medium">
                        <div className="flex items-center gap-2">
                          {r.name}
                          {selectedRecruiterId === r.id ? (
                            <ChevronUp className="h-3 w-3 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-3 w-3 text-muted-foreground" />
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 pr-4 text-right">{r.submissions}</td>
                      <td className="py-2.5 pr-4 text-right">{r.conversions}</td>
                      <td className="py-2.5 pr-4 text-right">
                        <Badge
                          variant="outline"
                          className={
                            r.conversionRate >= 20
                              ? "bg-green-500/15 text-green-400 border-green-500/20"
                              : r.conversionRate >= 10
                              ? "bg-blue-500/15 text-blue-400 border-blue-500/20"
                              : "bg-zinc-500/15 text-zinc-400 border-zinc-500/20"
                          }
                        >
                          {r.conversionRate}%
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-4 text-right">{formatINR(r.revenue)}</td>
                      <td className="py-2.5 text-right">
                        {r.avgTimeToHireDays > 0 ? `${r.avgTimeToHireDays}d` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
              No recruiter data for this period
            </div>
          )}
        </CardContent>
      </Card>

      {/* Selected Recruiter Detail */}
      {selectedRecruiter && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Pipeline Breakdown */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-base">{selectedRecruiter.name}</CardTitle>
              <CardDescription>Pipeline breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart
                  data={Object.entries(selectedRecruiter.pipelineBreakdown)
                    .filter(([, count]) => count > 0)
                    .map(([stage, count]) => ({ stage, count }))}
                  layout="vertical"
                  margin={{ left: 10, right: 20, top: 5, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
                  <XAxis
                    type="number"
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    axisLine={{ stroke: "var(--border)" }}
                  />
                  <YAxis
                    dataKey="stage"
                    type="category"
                    width={75}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) => [Number(value).toLocaleString(), "Candidates"]}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={20}>
                    {Object.entries(selectedRecruiter.pipelineBreakdown)
                      .filter(([, count]) => count > 0)
                      .map(([stage]) => (
                        <rect key={stage} fill={PIPELINE_COLORS[stage] || "#2dd4bf"} />
                      ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Source Effectiveness */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-base">Sources</CardTitle>
              <CardDescription>Top sourcing channels</CardDescription>
            </CardHeader>
            <CardContent>
              {selectedRecruiter.sourceBreakdown.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart
                    data={selectedRecruiter.sourceBreakdown}
                    margin={{ left: -10, right: 5, top: 5, bottom: 60 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis
                      dataKey="source"
                      angle={-45}
                      textAnchor="end"
                      tick={{ fill: "var(--muted-foreground)", fontSize: 9 }}
                      axisLine={{ stroke: "var(--border)" }}
                      interval={0}
                    />
                    <YAxis
                      tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value, name) => [
                        Number(value).toLocaleString(),
                        name === "count" ? "Total" : "Qualified",
                      ]}
                    />
                    <Bar dataKey="count" fill="#2dd4bf" radius={[3, 3, 0, 0]} barSize={10} />
                    <Bar dataKey="qualified" fill="#60a5fa" radius={[3, 3, 0, 0]} barSize={10} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
                  No source data
                </div>
              )}
            </CardContent>
          </Card>

          {/* Monthly Trend */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-base">Monthly Trend</CardTitle>
              <CardDescription>Submissions vs closures</CardDescription>
            </CardHeader>
            <CardContent>
              {selectedRecruiter.monthlyTrend.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart
                    data={selectedRecruiter.monthlyTrend.map((d) => ({
                      ...d,
                      label: formatMonth(d.month),
                    }))}
                    margin={{ left: 0, right: 10, top: 5, bottom: 5 }}
                  >
                    <defs>
                      <linearGradient id="subGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="closeGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                      axisLine={{ stroke: "var(--border)" }}
                    />
                    <YAxis
                      tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="submissions"
                      stroke="#2dd4bf"
                      strokeWidth={2}
                      fill="url(#subGradient)"
                    />
                    <Area
                      type="monotone"
                      dataKey="closures"
                      stroke="#60a5fa"
                      strokeWidth={2}
                      fill="url(#closeGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
                  No monthly data
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </motion.div>
  );
}

function KPICard({
  title,
  value,
  subtext,
  icon,
}: {
  title: string;
  value: string;
  subtext: string;
  icon: React.ReactNode;
}) {
  return (
    <Card className="transition-all duration-200 hover:shadow-md hover:border-primary/20">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className="text-muted-foreground">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="mt-1 text-xs text-muted-foreground">{subtext}</p>
      </CardContent>
    </Card>
  );
}
