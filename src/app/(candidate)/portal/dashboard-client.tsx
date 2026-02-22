"use client";

import { useState } from "react";
import Link from "next/link";
import {
  User,
  Upload,
  Briefcase,
  MessageSquare,
  MapPin,
  Clock,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { InsightCard, type Insight } from "@/components/insight-card";
import { PageTransition } from "@/components/page-transition";

interface CandidateData {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  city_of_residence: string | null;
  years_experience: number | null;
  tech_stack: string | null;
  resume_url: string | null;
  linkedin_url: string | null;
  highest_qualification: string | null;
  about_self: string | null;
  expected_ctc_lpa: number | null;
  notice_period_days: number | null;
  general_status: string | null;
  previous_work_exp: string | null;
}

interface DashboardClientProps {
  candidate: CandidateData | null;
  completeness: number;
  filledCount: number;
  totalFields: number;
  insights: Insight[];
}

const QUICK_ACTIONS = [
  {
    href: "/portal/profile",
    icon: User,
    title: "Update Profile",
    subtitle: "Keep your info current",
  },
  {
    href: "/portal/profile#resume",
    icon: Upload,
    title: "Upload Resume",
    subtitle: "Add or update your CV",
  },
  {
    href: "/portal/jobs",
    icon: Briefcase,
    title: "Browse Jobs",
    subtitle: "Find matching roles",
  },
  {
    href: "/portal/chat",
    icon: MessageSquare,
    title: "AI Career Agent",
    subtitle: "Get personalized advice",
  },
];

export function DashboardClient({
  candidate,
  completeness,
  filledCount,
  totalFields,
  insights: initialInsights,
}: DashboardClientProps) {
  const user = useAuth();
  const firstName = user.displayName.split(" ")[0];
  const [insights, setInsights] = useState<Insight[]>(initialInsights);
  const [generating, setGenerating] = useState(false);

  // SVG ring chart dimensions
  const size = 120;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (completeness / 100) * circumference;

  // Extract primary role from tech_stack
  const primaryRole = candidate?.tech_stack
    ? candidate.tech_stack.split(",")[0].trim()
    : null;

  async function generateInsights() {
    setGenerating(true);
    try {
      const res = await fetch("/api/intelligence/generate", {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.insights && Array.isArray(data.insights)) {
          setInsights(data.insights);
        }
      }
    } catch {
      // Silently fail — user can retry
    } finally {
      setGenerating(false);
    }
  }

  async function handleDismissInsight(insightId: string) {
    setInsights((prev) => prev.filter((i) => i.id !== insightId));
    // Fire-and-forget: mark as dismissed in DB
    fetch("/api/intelligence/dismiss", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ insightId }),
    }).catch(() => {});
  }

  return (
    <PageTransition>
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground">
          Welcome back, {firstName}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Your career dashboard at a glance
        </p>
      </div>

      {/* Top row: Completeness + Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Profile Completeness Card */}
        <div className="rounded-lg border border-border bg-card p-5 flex flex-col items-center justify-center hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">
            Profile Completeness
          </h3>
          <div className="relative">
            <svg
              width={size}
              height={size}
              className="transform -rotate-90"
            >
              {/* Background circle */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="var(--border)"
                strokeWidth={strokeWidth}
              />
              {/* Progress circle */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="var(--primary)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className="transition-all duration-500"
              />
            </svg>
            {/* Center text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-foreground">
                {completeness}%
              </span>
              <span className="text-xs text-muted-foreground">
                {filledCount}/{totalFields}
              </span>
            </div>
          </div>
          {completeness < 100 && (
            <Link
              href="/portal/profile"
              className="mt-3 text-sm text-primary hover:underline"
            >
              Complete your profile &rarr;
            </Link>
          )}
        </div>

        {/* Quick Actions Card */}
        <div className="md:col-span-2 rounded-lg border border-border bg-card p-5">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {QUICK_ACTIONS.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-start gap-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 hover:shadow-sm hover:-translate-y-0.5 p-3 transition-all duration-200"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {action.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {action.subtitle}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Market Position Summary */}
      {candidate && (
        <div className="rounded-lg border border-border bg-card p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">
            Your Market Position
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Role</p>
              <p className="text-sm font-medium text-foreground mt-0.5">
                {primaryRole || "Not set"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <MapPin className="h-3 w-3" /> Location
              </p>
              <p className="text-sm font-medium text-foreground mt-0.5">
                {candidate.city_of_residence || "Not set"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" /> Experience
              </p>
              <p className="text-sm font-medium text-foreground mt-0.5">
                {candidate.years_experience != null
                  ? `${candidate.years_experience} years`
                  : "Not set"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Status</p>
              <p className="text-sm font-medium text-foreground mt-0.5">
                {candidate.general_status || "Not set"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Career Intelligence Feed */}
      <div className="rounded-lg border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-primary" />
            Career Intelligence
          </h3>
          {candidate && (
            <button
              onClick={generateInsights}
              disabled={generating}
              className="flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${generating ? "animate-spin" : ""}`}
              />
              {generating
                ? "Generating..."
                : insights.length > 0
                  ? "Refresh"
                  : "Generate now"}
            </button>
          )}
        </div>
        {!candidate ? (
          <div className="rounded-lg border-2 border-dashed border-border p-8 text-center">
            <p className="text-sm text-muted-foreground">
              Complete your profile to unlock personalized career insights and
              job recommendations.
            </p>
            <Link
              href="/portal/profile"
              className="mt-3 inline-block text-sm text-primary hover:underline"
            >
              Set up your profile &rarr;
            </Link>
          </div>
        ) : insights.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {insights.map((insight) => (
              <InsightCard
                key={insight.id}
                insight={insight}
                onDismiss={handleDismissInsight}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg bg-secondary/20 p-4 text-center">
            <p className="text-sm text-muted-foreground">
              {generating
                ? "Analyzing market data and generating personalized insights..."
                : "Click \"Generate now\" to get personalized career insights based on current market data."}
            </p>
          </div>
        )}
      </div>
    </div>
    </PageTransition>
  );
}
