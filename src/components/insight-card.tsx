"use client";

import Link from "next/link";
import {
  TrendingUp,
  AlertTriangle,
  DollarSign,
  Building,
  Globe,
  User,
  Code,
  BarChart3,
  X,
} from "lucide-react";

export interface Insight {
  id: string;
  insight_type: string;
  title: string;
  body: string;
  cta_label: string | null;
  cta_url: string | null;
  relevance_score: number | null;
}

const ICON_MAP: Record<string, typeof TrendingUp> = {
  demand_trend: TrendingUp,
  skill_gap: AlertTriangle,
  salary_benchmark: DollarSign,
  hiring_velocity: Building,
  remote_opportunity: Globe,
  profile_tip: User,
  tech_trend: Code,
  market_comparison: BarChart3,
};

const COLOR_MAP: Record<string, string> = {
  demand_trend: "text-blue-600 bg-blue-50 dark:bg-blue-900/20",
  skill_gap: "text-amber-600 bg-amber-50 dark:bg-amber-900/20",
  salary_benchmark: "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20",
  hiring_velocity: "text-purple-600 bg-purple-50 dark:bg-purple-900/20",
  remote_opportunity: "text-cyan-600 bg-cyan-50 dark:bg-cyan-900/20",
  profile_tip: "text-orange-600 bg-orange-50 dark:bg-orange-900/20",
  tech_trend: "text-indigo-600 bg-indigo-50 dark:bg-indigo-900/20",
  market_comparison: "text-rose-600 bg-rose-50 dark:bg-rose-900/20",
};

interface InsightCardProps {
  insight: Insight;
  onDismiss: (id: string) => void;
}

export function InsightCard({ insight, onDismiss }: InsightCardProps) {
  const Icon = ICON_MAP[insight.insight_type] || TrendingUp;
  const color = COLOR_MAP[insight.insight_type] || COLOR_MAP.demand_trend;

  return (
    <div className="rounded-lg border border-border bg-card p-4 relative group hover:shadow-sm hover:-translate-y-0.5 transition-all duration-200">
      <button
        onClick={() => onDismiss(insight.id)}
        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-muted"
        aria-label="Dismiss insight"
      >
        <X className="h-3.5 w-3.5 text-muted-foreground" />
      </button>
      <div className="flex items-start gap-3">
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${color}`}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">{insight.title}</p>
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
            {insight.body}
          </p>
          {insight.cta_label && insight.cta_url && (
            <Link
              href={insight.cta_url}
              className="inline-block mt-2 text-xs font-medium text-primary hover:underline"
            >
              {insight.cta_label} &rarr;
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
