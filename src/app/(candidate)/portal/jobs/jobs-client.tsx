"use client";

import { useState, useMemo } from "react";
import {
  Briefcase,
  ExternalLink,
  MapPin,
  Clock,
  Search,
  Star,
} from "lucide-react";
import Link from "next/link";
import { PageTransition } from "@/components/page-transition";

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
  match: {
    overall_score: number;
    strengths: string[];
    gaps: string[];
    reasoning: string;
  } | null;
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

function ScoreBadge({
  score,
  size = "md",
}: {
  score: number;
  size?: "sm" | "md";
}) {
  const color =
    score >= 75
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400"
      : score >= 50
        ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400"
        : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";

  const px =
    size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-xs";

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

export function JobMatchesClient({
  airfulJobs,
  externalJobs,
  hasCandidate,
  candidateTechs,
}: Props) {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "airful" | "external">("all");
  const [showGaps, setShowGaps] = useState<string | null>(null);

  const sortedAirful = useMemo(
    () =>
      [...airfulJobs].sort(
        (a, b) =>
          (b.match?.overall_score ?? 0) - (a.match?.overall_score ?? 0)
      ),
    [airfulJobs]
  );
  const sortedExternal = useMemo(
    () => [...externalJobs].sort((a, b) => b.tag_score - a.tag_score),
    [externalJobs]
  );

  const searchLower = search.toLowerCase();
  const filteredAirful = sortedAirful.filter(
    (j) =>
      !search ||
      j.title.toLowerCase().includes(searchLower) ||
      j.technologies.toLowerCase().includes(searchLower)
  );
  const filteredExternal = sortedExternal.filter(
    (j) =>
      !search ||
      j.title.toLowerCase().includes(searchLower) ||
      (j.company || "").toLowerCase().includes(searchLower) ||
      j.tags.some((t) => t.toLowerCase().includes(searchLower))
  );

  return (
    <PageTransition>
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground">
            Job Matches
          </h1>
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
                tab === t
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t === "all"
                ? "All"
                : t === "airful"
                  ? `Airful (${filteredAirful.length})`
                  : `External (${filteredExternal.length})`}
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
              <div
                key={job.id}
                className="rounded-lg border border-border bg-card p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Link
                        href={job.apply_url}
                        className="text-sm font-medium text-foreground hover:text-primary truncate"
                      >
                        {job.title}
                      </Link>
                      {job.match && (
                        <ScoreBadge score={job.match.overall_score} />
                      )}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground mb-2">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {job.location}
                      </span>
                      {job.engagement && <span>{job.engagement}</span>}
                      {job.min_exp && <span>{job.min_exp}+ years</span>}
                      {job.industry && <span>{job.industry}</span>}
                    </div>
                    {job.technologies && (
                      <p className="text-xs text-muted-foreground/80 truncate">
                        {job.technologies}
                      </p>
                    )}
                    {job.match?.reasoning && (
                      <p className="text-xs text-muted-foreground mt-2 italic">
                        {job.match.reasoning}
                      </p>
                    )}
                    {job.match &&
                      (job.match.strengths.length > 0 ||
                        job.match.gaps.length > 0) && (
                        <button
                          onClick={() =>
                            setShowGaps(
                              showGaps === job.id ? null : job.id
                            )
                          }
                          className="text-[11px] text-primary hover:underline mt-1"
                        >
                          {showGaps === job.id
                            ? "Hide details"
                            : "Why this score?"}
                        </button>
                      )}
                    {showGaps === job.id && job.match && (
                      <div className="mt-2 grid grid-cols-2 gap-4 text-xs">
                        {job.match.strengths.length > 0 && (
                          <div>
                            <p className="font-medium text-emerald-700 dark:text-emerald-400 mb-1">
                              Strengths
                            </p>
                            <ul className="space-y-0.5 text-muted-foreground">
                              {job.match.strengths.map((s, i) => (
                                <li key={i}>
                                  &bull; {s}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {job.match.gaps.length > 0 && (
                          <div>
                            <p className="font-medium text-amber-700 dark:text-amber-400 mb-1">
                              Gaps
                            </p>
                            <ul className="space-y-0.5 text-muted-foreground">
                              {job.match.gaps.map((g, i) => (
                                <li key={i}>
                                  &bull; {g}
                                </li>
                              ))}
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
      {(tab === "all" || tab === "external") &&
        filteredExternal.length > 0 && (
          <div>
            {tab === "all" && (
              <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <Briefcase className="h-4 w-4" /> External Jobs
              </h2>
            )}
            <div className="space-y-2">
              {filteredExternal.slice(0, 50).map((job) => (
                <div
                  key={job.id}
                  className="rounded-lg border border-border bg-card p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-medium text-foreground truncate">
                          {job.title}
                        </p>
                        {job.tag_score > 0 && (
                          <ScoreBadge score={job.tag_score} size="sm" />
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                        {job.company && <span>{job.company}</span>}
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {job.location}
                        </span>
                        {job.salary_max && (
                          <span>
                            {job.salary_currency || "USD"}{" "}
                            {job.salary_min
                              ? `${Math.round(job.salary_min / 1000)}K-`
                              : ""}
                            {Math.round(job.salary_max / 1000)}K
                          </span>
                        )}
                        {job.posted_at && (
                          <span>
                            <Clock className="inline h-3 w-3" />{" "}
                            {timeAgo(job.posted_at)}
                          </span>
                        )}
                      </div>
                      {job.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {job.tags.slice(0, 6).map((tag) => {
                            const isMatch = candidateTechs.some(
                              (t) =>
                                t.toLowerCase() === tag.toLowerCase()
                            );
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
          <p className="text-sm text-muted-foreground">
            No jobs found matching your search
          </p>
        </div>
      )}
    </div>
    </PageTransition>
  );
}
