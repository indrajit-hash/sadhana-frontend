# Job Matching & Applications Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the placeholder Job Matches and Applications pages with working features: a jobs page showing published Airful JRs with AI match scores + external jobs with keyword matching, an application tracker with status timeline, and a communications inbox showing emails sent to the candidate.

**Architecture:** Job Matches combines two sources: (1) published Airful JRs scored against the candidate via the existing `scoreCandidate()` / `ai_match_results` table, and (2) external jobs from `external_jobs` table with lightweight tag-overlap scoring (no LLM calls). Applications page queries `candidate_applications` by candidate_id and renders a timeline. Communications inbox queries `candidate_communications` by candidate_id.

**Tech Stack:** Next.js 16, Supabase, existing scoreCandidate() for Airful JRs, tag matching for external jobs

---

### Task 1: Job Matches Page — Server Component

**Files:**
- Rewrite: `src/app/(candidate)/portal/jobs/page.tsx`

**Context:** This replaces the "Coming in Phase 3" placeholder. The server component fetches two types of jobs for the logged-in candidate:
1. **Airful JRs** (published, with existing AI match scores)
2. **External jobs** (from scraper, with keyword match score)

**Step 1: Implement the server component**

```typescript
// src/app/(candidate)/portal/jobs/page.tsx
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { JobMatchesClient } from "./jobs-client";

// Lightweight keyword overlap scoring (no LLM needed)
function computeTagScore(
  candidateTechs: string[],
  jobTags: string[]
): number {
  if (candidateTechs.length === 0 || jobTags.length === 0) return 0;
  const candidateSet = new Set(candidateTechs.map((t) => t.toLowerCase().trim()));
  let matches = 0;
  for (const tag of jobTags) {
    if (candidateSet.has(tag.toLowerCase().trim())) matches++;
  }
  return Math.round((matches / Math.max(candidateTechs.length, jobTags.length)) * 100);
}

export default async function JobMatchesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/portal/jobs");

  // Get candidate record + tech stack
  const { data: candidate } = await supabase
    .from("candidates")
    .select("id, tech_stack, years_experience, city_of_residence, preferred_cities, ready_to_relocate")
    .eq("user_id", user.id)
    .single();

  const candidateTechs = (candidate?.tech_stack || "")
    .split(/[,;]+/)
    .map((t: string) => t.trim())
    .filter(Boolean);

  // 1. Fetch published Airful JRs with match scores
  const { data: jrs } = await supabase
    .from("job_requisitions")
    .select("id, jr_number, position_name_text, mandatory_technologies, optional_technologies, preferred_cities, preferred_countries, engagement_type, hiring_industry_type, min_years_exp, jd_details, published_on_website")
    .eq("published_on_website", true)
    .order("updated_at", { ascending: false })
    .limit(50);

  // Get AI match scores for this candidate
  let matchScores: Record<string, { overall_score: number; strengths: string[]; gaps: string[]; reasoning: string }> = {};
  if (candidate && jrs && jrs.length > 0) {
    const jrIds = jrs.map((jr) => jr.id);
    const { data: scores } = await supabase
      .from("ai_match_results")
      .select("job_requisition_id, overall_score, strengths, gaps, reasoning")
      .eq("candidate_id", candidate.id)
      .in("job_requisition_id", jrIds);

    for (const s of scores || []) {
      matchScores[s.job_requisition_id] = {
        overall_score: s.overall_score,
        strengths: s.strengths || [],
        gaps: s.gaps || [],
        reasoning: s.reasoning || "",
      };
    }
  }

  const airfulJobs = (jrs || []).map((jr) => ({
    type: "airful" as const,
    id: jr.id,
    title: jr.position_name_text || jr.jr_number || "Untitled",
    company: "Airful",
    location: jr.preferred_cities || jr.preferred_countries || "Not specified",
    technologies: [jr.mandatory_technologies, jr.optional_technologies].filter(Boolean).join(", "),
    engagement: jr.engagement_type,
    industry: jr.hiring_industry_type,
    min_exp: jr.min_years_exp,
    jd_snippet: jr.jd_details ? jr.jd_details.slice(0, 200) + "..." : null,
    match: matchScores[jr.id] || null,
    apply_url: `/careers/${jr.id}`,
  }));

  // 2. Fetch external jobs with tag matching
  const { data: extJobs } = await supabase
    .from("external_jobs")
    .select("id, title, company, location, is_remote, tags, salary_min, salary_max, salary_currency, apply_url, posted_at, source")
    .eq("is_active", true)
    .order("posted_at", { ascending: false })
    .limit(200);

  const externalJobs = (extJobs || []).map((job) => ({
    type: "external" as const,
    id: job.id,
    title: job.title,
    company: job.company,
    location: job.location || (job.is_remote ? "Remote" : "Not specified"),
    is_remote: job.is_remote,
    tags: job.tags || [],
    salary_min: job.salary_min,
    salary_max: job.salary_max,
    salary_currency: job.salary_currency,
    apply_url: job.apply_url,
    posted_at: job.posted_at,
    source: job.source,
    tag_score: computeTagScore(candidateTechs, job.tags || []),
  }));

  return (
    <JobMatchesClient
      airfulJobs={airfulJobs}
      externalJobs={externalJobs}
      hasCandidate={!!candidate}
      candidateTechs={candidateTechs}
    />
  );
}
```

**Step 2: Commit**

```bash
git add src/app/\(candidate\)/portal/jobs/page.tsx
git commit -m "feat: job matches server component with AI + tag scoring"
```

---

### Task 2: Job Matches Client Component

**Files:**
- Create: `src/app/(candidate)/portal/jobs/jobs-client.tsx`

**Step 1: Build the client component**

```typescript
// src/app/(candidate)/portal/jobs/jobs-client.tsx
"use client";

import { useState, useMemo } from "react";
import { Briefcase, ExternalLink, MapPin, Clock, Search, Star } from "lucide-react";
import Link from "next/link";

interface AirfulJob {
  type: "airful";
  id: string;
  title: string;
  company: string;
  location: string;
  technologies: string;
  engagement: string | null;
  industry: string | null;
  min_exp: number | null;
  jd_snippet: string | null;
  match: { overall_score: number; strengths: string[]; gaps: string[]; reasoning: string } | null;
  apply_url: string;
}

interface ExternalJob {
  type: "external";
  id: string;
  title: string;
  company: string | null;
  location: string;
  is_remote: boolean;
  tags: string[];
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  apply_url: string | null;
  posted_at: string | null;
  source: string;
  tag_score: number;
}

interface Props {
  airfulJobs: AirfulJob[];
  externalJobs: ExternalJob[];
  hasCandidate: boolean;
  candidateTechs: string[];
}

function ScoreBadge({ score, size = "md" }: { score: number; size?: "sm" | "md" }) {
  const color =
    score >= 75 ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400" :
    score >= 50 ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" :
    "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";

  const px = size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-xs";

  return (
    <span className={`rounded-full font-semibold ${color} ${px}`}>
      {score}% match
    </span>
  );
}

function timeAgo(date: string | null): string {
  if (!date) return "";
  const diff = Date.now() - new Date(date).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "1d ago";
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

export function JobMatchesClient({ airfulJobs, externalJobs, hasCandidate, candidateTechs }: Props) {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "airful" | "external">("all");
  const [showGaps, setShowGaps] = useState<string | null>(null);

  // Sort: Airful by match score, external by tag_score
  const sortedAirful = useMemo(
    () => [...airfulJobs].sort((a, b) => (b.match?.overall_score ?? 0) - (a.match?.overall_score ?? 0)),
    [airfulJobs]
  );
  const sortedExternal = useMemo(
    () => [...externalJobs].sort((a, b) => b.tag_score - a.tag_score),
    [externalJobs]
  );

  const filteredAirful = sortedAirful.filter(
    (j) => !search || j.title.toLowerCase().includes(search.toLowerCase()) || j.technologies.toLowerCase().includes(search.toLowerCase())
  );
  const filteredExternal = sortedExternal.filter(
    (j) => !search || j.title.toLowerCase().includes(search.toLowerCase()) || (j.company || "").toLowerCase().includes(search.toLowerCase()) || j.tags.some((t) => t.includes(search.toLowerCase()))
  );

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Job Matches</h1>
          <p className="text-sm text-muted-foreground">
            {hasCandidate
              ? `Showing ${filteredAirful.length} Airful roles + ${filteredExternal.length} external jobs ranked by your profile`
              : "Complete your profile to see personalized match scores"}
          </p>
        </div>
      </div>

      {/* Search + Tabs */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by title, company, or tech..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-md border border-border bg-background text-sm"
          />
        </div>
        <div className="flex gap-1 rounded-md border border-border p-0.5">
          {(["all", "airful", "external"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t === "all" ? "All" : t === "airful" ? `Airful (${filteredAirful.length})` : `External (${filteredExternal.length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Airful JRs Section */}
      {(tab === "all" || tab === "airful") && filteredAirful.length > 0 && (
        <div className="mb-8">
          {tab === "all" && (
            <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Star className="h-4 w-4 text-primary" /> Airful Roles
            </h2>
          )}
          <div className="space-y-3">
            {filteredAirful.map((job) => (
              <div key={job.id} className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Link href={job.apply_url} className="text-sm font-medium text-foreground hover:text-primary truncate">
                        {job.title}
                      </Link>
                      {job.match && <ScoreBadge score={job.match.overall_score} />}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground mb-2">
                      <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{job.location}</span>
                      {job.engagement && <span>{job.engagement}</span>}
                      {job.min_exp && <span>{job.min_exp}+ years</span>}
                      {job.industry && <span>{job.industry}</span>}
                    </div>
                    {job.technologies && (
                      <p className="text-xs text-muted-foreground/80 truncate">{job.technologies}</p>
                    )}
                    {job.match?.reasoning && (
                      <p className="text-xs text-muted-foreground mt-2 italic">{job.match.reasoning}</p>
                    )}
                    {/* Expandable strengths/gaps */}
                    {job.match && (job.match.strengths.length > 0 || job.match.gaps.length > 0) && (
                      <button
                        onClick={() => setShowGaps(showGaps === job.id ? null : job.id)}
                        className="text-[11px] text-primary hover:underline mt-1"
                      >
                        {showGaps === job.id ? "Hide details" : "Why this score?"}
                      </button>
                    )}
                    {showGaps === job.id && job.match && (
                      <div className="mt-2 grid grid-cols-2 gap-4 text-xs">
                        {job.match.strengths.length > 0 && (
                          <div>
                            <p className="font-medium text-emerald-700 dark:text-emerald-400 mb-1">Strengths</p>
                            <ul className="space-y-0.5 text-muted-foreground">
                              {job.match.strengths.map((s, i) => <li key={i}>• {s}</li>)}
                            </ul>
                          </div>
                        )}
                        {job.match.gaps.length > 0 && (
                          <div>
                            <p className="font-medium text-amber-700 dark:text-amber-400 mb-1">Gaps</p>
                            <ul className="space-y-0.5 text-muted-foreground">
                              {job.match.gaps.map((g, i) => <li key={i}>• {g}</li>)}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <Link
                    href={job.apply_url}
                    className="shrink-0 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:opacity-90"
                  >
                    View & Apply
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* External Jobs Section */}
      {(tab === "all" || tab === "external") && filteredExternal.length > 0 && (
        <div>
          {tab === "all" && (
            <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Briefcase className="h-4 w-4" /> External Jobs
            </h2>
          )}
          <div className="space-y-2">
            {filteredExternal.slice(0, 50).map((job) => (
              <div key={job.id} className="rounded-lg border border-border bg-card p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="text-sm font-medium text-foreground truncate">{job.title}</p>
                      {job.tag_score > 0 && <ScoreBadge score={job.tag_score} size="sm" />}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                      {job.company && <span>{job.company}</span>}
                      <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{job.location}</span>
                      {job.salary_max && (
                        <span>
                          {job.salary_currency || "USD"} {job.salary_min ? `${Math.round(job.salary_min / 1000)}K-` : ""}
                          {Math.round(job.salary_max / 1000)}K
                        </span>
                      )}
                      {job.posted_at && <span><Clock className="inline h-3 w-3" /> {timeAgo(job.posted_at)}</span>}
                    </div>
                    {job.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {job.tags.slice(0, 6).map((tag) => {
                          const isMatch = candidateTechs.some((t) => t.toLowerCase() === tag.toLowerCase());
                          return (
                            <span
                              key={tag}
                              className={`px-1.5 py-0.5 rounded text-[10px] ${
                                isMatch
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 font-medium"
                                  : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {tag}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {job.apply_url && (
                    <a
                      href={job.apply_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 px-2.5 py-1 rounded-md border border-border text-xs font-medium text-foreground hover:bg-muted flex items-center gap-1"
                    >
                      Apply <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
          {filteredExternal.length > 50 && (
            <p className="text-xs text-muted-foreground text-center mt-4">
              Showing top 50 of {filteredExternal.length} matching jobs
            </p>
          )}
        </div>
      )}

      {/* Empty state */}
      {filteredAirful.length === 0 && filteredExternal.length === 0 && (
        <div className="rounded-lg border border-dashed border-border p-12 text-center">
          <Briefcase className="h-8 w-8 mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-sm text-muted-foreground">No jobs found matching your search</p>
        </div>
      )}
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add src/app/\(candidate\)/portal/jobs/jobs-client.tsx
git commit -m "feat: job matches client with scores, gaps, and tag highlighting"
```

---

### Task 3: Applications Page

**Files:**
- Rewrite: `src/app/(candidate)/portal/applications/page.tsx`
- Create: `src/app/(candidate)/portal/applications/applications-client.tsx`

**Context:** Shows the candidate's application history from `candidate_applications` table + emails from `candidate_communications`. The candidate_applications.candidate_id is linked via the candidates table (which has user_id).

**Step 1: Server component**

```typescript
// src/app/(candidate)/portal/applications/page.tsx
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ApplicationsClient } from "./applications-client";

export default async function ApplicationsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/portal/applications");

  const { data: candidate } = await supabase
    .from("candidates")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!candidate) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <h1 className="text-xl font-semibold text-foreground mb-2">My Applications</h1>
        <div className="rounded-lg border border-dashed border-border p-12 text-center">
          <p className="text-sm text-muted-foreground">Complete your profile to track applications.</p>
        </div>
      </div>
    );
  }

  // Fetch applications
  const { data: applications } = await supabase
    .from("candidate_applications")
    .select("id, position_name, status, applied_at, status_changed_at, job_requisition_id, created_at")
    .eq("candidate_id", candidate.id)
    .order("created_at", { ascending: false })
    .limit(50);

  // Fetch communications
  const { data: communications } = await supabase
    .from("candidate_communications")
    .select("id, subject, status, sent_at, recipient_email")
    .eq("candidate_id", candidate.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <ApplicationsClient
      applications={applications || []}
      communications={communications || []}
    />
  );
}
```

**Step 2: Client component**

```typescript
// src/app/(candidate)/portal/applications/applications-client.tsx
"use client";

import { useState } from "react";
import { FileText, Mail, Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react";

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
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function ApplicationsClient({ applications, communications }: Props) {
  const [tab, setTab] = useState<"applications" | "messages">("applications");

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-xl font-semibold text-foreground mb-2">My Applications</h1>
      <p className="text-sm text-muted-foreground mb-6">Track your application progress and communications.</p>

      {/* Tabs */}
      <div className="flex gap-1 rounded-md border border-border p-0.5 w-fit mb-6">
        <button
          onClick={() => setTab("applications")}
          className={`px-3 py-1.5 text-xs font-medium rounded transition-colors flex items-center gap-1.5 ${
            tab === "applications" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileText className="h-3.5 w-3.5" /> Applications ({applications.length})
        </button>
        <button
          onClick={() => setTab("messages")}
          className={`px-3 py-1.5 text-xs font-medium rounded transition-colors flex items-center gap-1.5 ${
            tab === "messages" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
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
              <p className="text-sm text-muted-foreground">No applications yet</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Apply to jobs from the Job Matches page</p>
            </div>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => {
                const status = app.status || "New";
                const StatusIcon = STATUS_ICONS[status] || AlertCircle;
                const statusColor = STATUS_COLORS[status] || STATUS_COLORS.New;

                return (
                  <div key={app.id} className="rounded-lg border border-border bg-card p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {app.position_name || "Position not specified"}
                        </p>
                        <div className="flex gap-3 text-xs text-muted-foreground mt-1">
                          <span>Applied {formatDate(app.applied_at || app.created_at)}</span>
                          {app.status_changed_at && (
                            <span>Updated {formatDate(app.status_changed_at)}</span>
                          )}
                        </div>
                      </div>
                      <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${statusColor}`}>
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
              <p className="text-xs text-muted-foreground/60 mt-1">You&apos;ll see recruiter communications here</p>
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
                  <div key={comm.id} className="rounded-lg border border-border bg-card p-3">
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-foreground truncate">{comm.subject}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(comm.sent_at)} · {comm.recipient_email}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
                        <span className={`h-2 w-2 rounded-full ${statusDot}`} />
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
  );
}
```

**Step 3: Commit**

```bash
git add src/app/\(candidate\)/portal/applications/page.tsx src/app/\(candidate\)/portal/applications/applications-client.tsx
git commit -m "feat: applications page with tracker + communications inbox"
```

---

### Task 4: Build + Deploy + Verify

**Step 1: Build locally**

```bash
npm run build
```

Fix any type errors or import issues.

**Step 2: Deploy**

```bash
git push origin main
```

**Step 3: E2E Verification with Playwright**

1. Log in to `hub.airful.work` as test candidate
2. Navigate to **Job Matches**:
   - Verify Airful JRs section shows published roles
   - Verify External Jobs section shows scraped jobs
   - Verify tag highlighting (matching tags in green)
   - Test search filter
   - Click "Why this score?" on an Airful JR with a match → strengths/gaps expand
3. Navigate to **Applications**:
   - If test candidate has applications, verify they appear with status badges
   - Switch to Messages tab
   - If test candidate has communications, verify they appear
   - Check empty states render properly for candidates with no data
4. Verify sidebar navigation still works correctly
5. Check dashboard still loads properly
