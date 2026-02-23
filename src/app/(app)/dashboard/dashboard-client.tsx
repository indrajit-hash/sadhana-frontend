"use client";

import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import {
  TrendingUp,
  Users,
  Briefcase,
  DollarSign,
  ClipboardList,
  ArrowRight,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export interface DashboardData {
  totalCandidates: number;
  recentCandidates: number;
  totalInterviews: number;
  openJRs: number;
  totalPositions: number;
  totalJRs: number;
  pipeline: { stage: string; count: number }[];
  sources: { name: string; total: number; qualified: number }[];
  jrsByPriority: { priority: string; count: number }[];
  jrAging: {
    over90: number;
    d60to90: number;
    d30to60: number;
    under30: number;
  };
  financialMonthly: { month: string; revenue: number }[];
  avgCurrentCTC: number;
  avgExpectedCTC: number;
  avgFinalCTC: number;
  totalEstRevenue: number;
  totalActualRevenue: number;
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

const PRIORITY_COLORS: Record<string, string> = {
  P1: "#f87171",
  P2: "#fbbf24",
  P3: "#60a5fa",
  Other: "#2dd4bf",
};

function formatLPA(value: number): string {
  if (value === 0) return "—";
  if (value >= 100) return `₹${(value / 100).toFixed(1)}Cr`;
  if (value >= 1) return `₹${value.toFixed(1)}L`;
  return `₹${(value * 100).toFixed(0)}K`;
}

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toLocaleString();
}

function formatMonth(yyyymm: string): string {
  const [y, m] = yyyymm.split("-");
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${months[parseInt(m, 10) - 1]} ${y.slice(2)}`;
}

const tooltipStyle = {
  backgroundColor: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: "8px",
  color: "var(--popover-foreground)",
  fontSize: "12px",
};

export function DashboardClient({ data }: { data: DashboardData }) {
  // Conversion rates (skip rejected from the funnel)
  const funnelStages = data.pipeline.filter((p) => p.stage !== "Rejected");
  const conversionRates: { label: string; rate: string }[] = [];
  for (let i = 0; i < funnelStages.length - 1; i++) {
    const from = funnelStages[i];
    const to = funnelStages[i + 1];
    if (from.count > 0) {
      conversionRates.push({
        label: `${from.stage} → ${to.stage}`,
        rate: ((to.count / from.count) * 100).toFixed(0),
      });
    }
  }

  const formattedFinancial = data.financialMonthly.map((d) => ({
    ...d,
    label: formatMonth(d.month),
  }));

  return (
    <motion.div
      className="space-y-6 p-6"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Recruitment pipeline overview
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Candidates"
          value={formatCompact(data.totalCandidates)}
          subtext={`+${data.recentCandidates} this month`}
          icon={<Users className="h-4 w-4" />}
        />
        <KPICard
          title="Open Requisitions"
          value={data.openJRs.toString()}
          subtext={`${data.totalPositions} total positions`}
          icon={<Briefcase className="h-4 w-4" />}
        />
        <KPICard
          title="Est. Revenue"
          value={formatLPA(data.totalEstRevenue)}
          subtext={
            data.totalActualRevenue > 0
              ? `${formatLPA(data.totalActualRevenue)} actual`
              : "No closures yet"
          }
          icon={<DollarSign className="h-4 w-4" />}
        />
        <KPICard
          title="Interviews"
          value={formatCompact(data.totalInterviews)}
          subtext={`Across ${data.totalJRs} requisitions`}
          icon={<ClipboardList className="h-4 w-4" />}
        />
      </div>

      {/* Pipeline Funnel + Source Performance */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        {/* Pipeline Funnel */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">Pipeline Funnel</CardTitle>
            <CardDescription>
              Candidate distribution across stages
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={data.pipeline}
                layout="vertical"
                margin={{ left: 10, right: 20, top: 5, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="var(--border)"
                />
                <XAxis
                  type="number"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  tickFormatter={formatCompact}
                  axisLine={{ stroke: "var(--border)" }}
                />
                <YAxis
                  dataKey="stage"
                  type="category"
                  width={75}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [
                    Number(value).toLocaleString(),
                    "Candidates",
                  ]}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={24} animationDuration={800} animationEasing="ease-out">
                  {data.pipeline.map((entry) => (
                    <Cell
                      key={entry.stage}
                      fill={PIPELINE_COLORS[entry.stage] || "#2dd4bf"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            {/* Conversion rate chips */}
            {conversionRates.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {conversionRates.map((cr) => (
                  <span
                    key={cr.label}
                    className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground"
                  >
                    {cr.label}:{" "}
                    <span className="font-semibold text-foreground">
                      {cr.rate}%
                    </span>
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Source Performance */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Top Sources</CardTitle>
            <CardDescription>By candidate volume</CardDescription>
          </CardHeader>
          <CardContent>
            {data.sources.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={data.sources}
                  margin={{ left: -10, right: 5, top: 5, bottom: 60 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border)"
                  />
                  <XAxis
                    dataKey="name"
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
                    tickFormatter={formatCompact}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value, name) => [
                      Number(value).toLocaleString(),
                      name === "total" ? "Total" : "Qualified",
                    ]}
                  />
                  <Bar
                    dataKey="total"
                    fill="#2dd4bf"
                    radius={[3, 3, 0, 0]}
                    barSize={10}
                    animationDuration={800}
                    animationEasing="ease-out"
                  />
                  <Bar
                    dataKey="qualified"
                    fill="#60a5fa"
                    radius={[3, 3, 0, 0]}
                    barSize={10}
                    animationDuration={1000}
                    animationEasing="ease-out"
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                No source data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* JR Health + Financial */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* JR Health */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">JR Health</CardTitle>
            <CardDescription>
              Priority breakdown &amp; aging
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.jrsByPriority.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={data.jrsByPriority}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      dataKey="count"
                      nameKey="priority"
                      paddingAngle={2}
                      strokeWidth={0}
                      animationDuration={800}
                      animationEasing="ease-out"
                    >
                      {data.jrsByPriority.map((entry) => (
                        <Cell
                          key={entry.priority}
                          fill={
                            PRIORITY_COLORS[entry.priority] || "#2dd4bf"
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value, name) => [
                        `${value} JRs`,
                        String(name),
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                {/* Legend */}
                <div className="flex flex-wrap justify-center gap-3 text-xs">
                  {data.jrsByPriority.map((entry) => (
                    <div
                      key={entry.priority}
                      className="flex items-center gap-1.5"
                    >
                      <div
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor:
                            PRIORITY_COLORS[entry.priority] || "#2dd4bf",
                        }}
                      />
                      <span className="text-muted-foreground">
                        {entry.priority}{" "}
                        <span className="font-medium text-foreground">
                          {entry.count}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
                {/* Aging badges */}
                <div className="mt-4 space-y-2">
                  {data.jrAging.over90 > 0 && (
                    <AgingBadge
                      label="> 90 days"
                      count={data.jrAging.over90}
                      color="bg-red-500/15 text-red-400"
                    />
                  )}
                  {data.jrAging.d60to90 > 0 && (
                    <AgingBadge
                      label="60–90 days"
                      count={data.jrAging.d60to90}
                      color="bg-amber-500/15 text-amber-400"
                    />
                  )}
                  {data.jrAging.d30to60 > 0 && (
                    <AgingBadge
                      label="30–60 days"
                      count={data.jrAging.d30to60}
                      color="bg-blue-500/15 text-blue-400"
                    />
                  )}
                  {data.jrAging.under30 > 0 && (
                    <AgingBadge
                      label="< 30 days"
                      count={data.jrAging.under30}
                      color="bg-emerald-500/15 text-emerald-400"
                    />
                  )}
                </div>
              </>
            ) : (
              <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                No JR data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Financial Overview */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Financial Overview</CardTitle>
            <CardDescription>
              Revenue trend &amp; CTC comparison
            </CardDescription>
          </CardHeader>
          <CardContent>
            {formattedFinancial.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart
                    data={formattedFinancial}
                    margin={{ left: 10, right: 10, top: 5, bottom: 5 }}
                  >
                    <defs>
                      <linearGradient
                        id="revenueGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#2dd4bf"
                          stopOpacity={0.3}
                        />
                        <stop
                          offset="95%"
                          stopColor="#2dd4bf"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border)"
                    />
                    <XAxis
                      dataKey="label"
                      tick={{
                        fill: "var(--muted-foreground)",
                        fontSize: 11,
                      }}
                      axisLine={{ stroke: "var(--border)" }}
                    />
                    <YAxis
                      tick={{
                        fill: "var(--muted-foreground)",
                        fontSize: 11,
                      }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => formatLPA(v)}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value) => [
                        formatLPA(Number(value)),
                        "Revenue",
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#2dd4bf"
                      strokeWidth={2}
                      fill="url(#revenueGradient)"
                      animationDuration={1000}
                      animationEasing="ease-out"
                    />
                  </AreaChart>
                </ResponsiveContainer>
                {/* CTC comparison */}
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <CTCCard
                    label="Avg Current CTC"
                    value={data.avgCurrentCTC}
                  />
                  <CTCCard
                    label="Avg Expected CTC"
                    value={data.avgExpectedCTC}
                    comparison={
                      data.avgCurrentCTC > 0
                        ? ((data.avgExpectedCTC - data.avgCurrentCTC) /
                            data.avgCurrentCTC) *
                          100
                        : undefined
                    }
                  />
                  <CTCCard
                    label="Avg Final CTC"
                    value={data.avgFinalCTC}
                    comparison={
                      data.avgCurrentCTC > 0
                        ? ((data.avgFinalCTC - data.avgCurrentCTC) /
                            data.avgCurrentCTC) *
                          100
                        : undefined
                    }
                  />
                </div>
              </>
            ) : (
              <div className="flex h-[280px] flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                <DollarSign className="h-8 w-8 opacity-30" />
                <p>No closure data yet</p>
                <p className="text-xs">
                  Revenue charts will appear once candidates have closure dates
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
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
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="text-muted-foreground">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <TrendingUp className="h-3 w-3" />
          {subtext}
        </p>
      </CardContent>
    </Card>
  );
}

function AgingBadge({
  label,
  count,
  color,
}: {
  label: string;
  count: number;
  color: string;
}) {
  return (
    <div
      className={`flex items-center justify-between rounded-md px-3 py-1.5 text-xs ${color}`}
    >
      <span>{label}</span>
      <span className="font-semibold">{count} JRs</span>
    </div>
  );
}

function CTCCard({
  label,
  value,
  comparison,
}: {
  label: string;
  value: number;
  comparison?: number;
}) {
  return (
    <div className="rounded-lg border bg-muted/30 p-3">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-lg font-semibold">{formatLPA(value)}</p>
      {comparison !== undefined && comparison !== 0 && (
        <p
          className={`mt-0.5 text-[11px] font-medium ${
            comparison > 0 ? "text-emerald-400" : "text-red-400"
          }`}
        >
          {comparison > 0 ? "+" : ""}
          {comparison.toFixed(0)}% vs current
        </p>
      )}
    </div>
  );
}
