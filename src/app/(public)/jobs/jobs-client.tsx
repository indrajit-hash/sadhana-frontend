"use client";

import { useState, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Briefcase,
  MapPin,
  Globe,
  ExternalLink,
  DollarSign,
} from "lucide-react";
import { PubContainer } from "@/components/public/ui/pub-container";
import { PubBadge } from "@/components/public/ui/pub-badge";
import type { ExternalJob } from "@/lib/external-job-types";
import { SOURCE_LABELS } from "@/lib/external-job-types";

function timeAgo(dateString: string | null): string {
  if (!dateString) return "";
  const now = Date.now();
  const then = new Date(dateString).getTime();
  const seconds = Math.floor((now - then) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days !== 1 ? "s" : ""} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months !== 1 ? "s" : ""} ago`;
  const years = Math.floor(months / 12);
  return `${years} year${years !== 1 ? "s" : ""} ago`;
}

function formatSalary(min: number | null, max: number | null, currency: string | null): string | null {
  if (!min && !max) return null;
  const c = currency || "USD";
  const fmt = (n: number) => {
    if (n >= 1000) return `${Math.round(n / 1000)}k`;
    return String(n);
  };
  if (min && max) return `${c} ${fmt(min)} – ${fmt(max)}`;
  if (min) return `${c} ${fmt(min)}+`;
  if (max) return `Up to ${c} ${fmt(max)}`;
  return null;
}

const SOURCE_BADGE_COLORS: Record<string, string> = {
  remoteok: "#2a9d97",
  jobicy: "#6366f1",
  arbeitnow: "#f59e0b",
  hn_whoishiring: "#ff6600",
};

interface AvailableFilters {
  sources: string[];
  topTags: string[];
}

export function JobsClient({
  jobs,
  availableFilters,
}: {
  jobs: ExternalJob[];
  availableFilters: AvailableFilters;
}) {
  const [search, setSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [remoteOnly, setRemoteOnly] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const filtered = useMemo(() => {
    return jobs.filter((job) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const haystack = [
          job.title,
          job.company,
          job.location,
          job.description_plain,
          ...(job.tags || []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!q.split(/\s+/).every((term) => haystack.includes(term))) return false;
      }
      if (selectedSources.length > 0 && !selectedSources.includes(job.source))
        return false;
      if (selectedTags.length > 0 && !selectedTags.some((t) => job.tags?.includes(t)))
        return false;
      if (remoteOnly && !job.is_remote) return false;
      return true;
    });
  }, [jobs, searchQuery, selectedSources, selectedTags, remoteOnly]);

  const handleSearch = useCallback((value: string) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setSearchQuery(value.trim()), 250);
  }, []);

  const toggleSource = (source: string) => {
    setSelectedSources((prev) =>
      prev.includes(source) ? prev.filter((s) => s !== source) : [...prev, source]
    );
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const hasFilters = selectedSources.length > 0 || selectedTags.length > 0 || remoteOnly;

  return (
    <section className="min-h-screen py-24 lg:py-32">
      <PubContainer size="lg">
        {/* Hero */}
        <div className="text-center mb-16">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight">
            Browse <span className="gradient-text">Tech Jobs</span>
          </h1>
          <p
            className="mt-4 text-lg max-w-2xl mx-auto"
            style={{ color: "var(--pub-fg-muted)" }}
          >
            Aggregated from top job boards — remote, India-based, and global opportunities
          </p>
        </div>

        {/* Search + count */}
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
          <div className="relative w-full sm:max-w-md">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4"
              style={{ color: "var(--pub-fg-subtle)" }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search by role, company, or tech..."
              className="w-full rounded-full pl-11 pr-4 py-2.5 text-sm transition-colors focus:outline-none focus:ring-1"
              style={{
                backgroundColor: "var(--pub-surface)",
                border: "1px solid var(--pub-border)",
                color: "var(--pub-fg)",
              }}
            />
          </div>
          <p className="text-sm shrink-0" style={{ color: "var(--pub-fg-subtle)" }}>
            <span style={{ color: "var(--pub-fg-muted)", fontWeight: 500 }}>
              {filtered.length}
            </span>{" "}
            job{filtered.length !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Filters */}
        <div className="mb-10 space-y-3">
          {/* Source filters */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium" style={{ color: "var(--pub-fg-subtle)" }}>
              Source:
            </span>
            {availableFilters.sources.map((src) => (
              <button
                key={src}
                onClick={() => toggleSource(src)}
                className="px-2.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer border"
                style={{
                  backgroundColor: selectedSources.includes(src)
                    ? SOURCE_BADGE_COLORS[src] || "var(--pub-accent)"
                    : "transparent",
                  borderColor: SOURCE_BADGE_COLORS[src] || "var(--pub-border)",
                  color: selectedSources.includes(src)
                    ? "#fff"
                    : "var(--pub-fg-muted)",
                }}
              >
                {SOURCE_LABELS[src as ExternalJob["source"]] || src}
              </button>
            ))}
            <button
              onClick={() => setRemoteOnly(!remoteOnly)}
              className="px-2.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer border flex items-center gap-1"
              style={{
                backgroundColor: remoteOnly ? "var(--pub-accent)" : "transparent",
                borderColor: "var(--pub-border)",
                color: remoteOnly ? "#fff" : "var(--pub-fg-muted)",
              }}
            >
              <Globe className="h-3 w-3" />
              Remote only
            </button>
            {hasFilters && (
              <button
                onClick={() => {
                  setSelectedSources([]);
                  setSelectedTags([]);
                  setRemoteOnly(false);
                }}
                className="px-2.5 py-1 text-xs cursor-pointer"
                style={{ color: "var(--pub-fg-subtle)" }}
              >
                Clear all
              </button>
            )}
          </div>

          {/* Tag filters */}
          {availableFilters.topTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium mr-1" style={{ color: "var(--pub-fg-subtle)" }}>
                Tech:
              </span>
              {availableFilters.topTags.slice(0, 15).map((tag) => (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className="px-2 py-0.5 rounded-full text-[11px] transition-all cursor-pointer border"
                  style={{
                    backgroundColor: selectedTags.includes(tag)
                      ? "var(--pub-accent-soft)"
                      : "transparent",
                    borderColor: selectedTags.includes(tag)
                      ? "var(--pub-accent)"
                      : "var(--pub-border)",
                    color: selectedTags.includes(tag)
                      ? "var(--pub-accent)"
                      : "var(--pub-fg-subtle)",
                  }}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((job) => {
              const visibleTags = (job.tags || []).slice(0, 5);
              const remaining = (job.tags || []).length - 5;
              const salary = formatSalary(job.salary_min, job.salary_max, job.salary_currency);

              return (
                <Link
                  key={job.id}
                  href={`/jobs/${job.id}`}
                  className="lux-card rounded-2xl p-6 block group"
                >
                  {/* Header: title + source badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2
                        className="text-lg font-semibold transition-colors truncate"
                        style={{ color: "var(--pub-fg)" }}
                      >
                        {job.title}
                      </h2>
                      {job.company && (
                        <p
                          className="text-sm mt-0.5"
                          style={{ color: "var(--pub-fg-muted)" }}
                        >
                          {job.company}
                        </p>
                      )}
                    </div>
                    <span
                      className="shrink-0 px-2 py-0.5 rounded text-[10px] font-medium"
                      style={{
                        backgroundColor: `${SOURCE_BADGE_COLORS[job.source] || "var(--pub-accent)"}20`,
                        color: SOURCE_BADGE_COLORS[job.source] || "var(--pub-accent)",
                      }}
                    >
                      {SOURCE_LABELS[job.source]}
                    </span>
                  </div>

                  {/* Info row */}
                  <div
                    className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-sm"
                    style={{ color: "var(--pub-fg-muted)" }}
                  >
                    {job.location && (
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {job.location}
                      </span>
                    )}
                    {job.is_remote && (
                      <span className="flex items-center gap-1.5">
                        <Globe className="h-3.5 w-3.5" />
                        Remote
                      </span>
                    )}
                    {job.job_type && (
                      <span className="flex items-center gap-1.5">
                        <Briefcase className="h-3.5 w-3.5" />
                        {job.job_type}
                      </span>
                    )}
                    {salary && (
                      <span className="flex items-center gap-1.5">
                        <DollarSign className="h-3.5 w-3.5" />
                        {salary}
                      </span>
                    )}
                  </div>

                  {/* Tags */}
                  {visibleTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {visibleTags.map((tag) => (
                        <PubBadge key={tag} variant="glow">
                          {tag}
                        </PubBadge>
                      ))}
                      {remaining > 0 && (
                        <PubBadge variant="default">+{remaining} more</PubBadge>
                      )}
                    </div>
                  )}

                  {/* Footer: apply + time */}
                  <div
                    className="flex items-center justify-between mt-5 pt-4 border-t"
                    style={{ borderColor: "var(--pub-border)" }}
                  >
                    {job.apply_url && (
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          window.open(job.apply_url!, "_blank", "noopener,noreferrer");
                        }}
                        className="flex items-center gap-1.5 text-sm font-medium cursor-pointer hover:opacity-80 transition-opacity"
                        style={{ color: "var(--pub-accent)" }}
                      >
                        Apply
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    )}
                    {job.posted_at && (
                      <span
                        className="text-xs ml-auto"
                        style={{ color: "var(--pub-fg-subtle)" }}
                      >
                        {timeAgo(job.posted_at)}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="lux-surface rounded-2xl p-12 max-w-md">
              <Briefcase
                className="mx-auto h-10 w-10 mb-4"
                style={{ color: "var(--pub-fg-subtle)" }}
              />
              <h3
                className="text-lg font-semibold"
                style={{ color: "var(--pub-fg)" }}
              >
                No jobs found
              </h3>
              <p
                className="mt-2 text-sm"
                style={{ color: "var(--pub-fg-subtle)" }}
              >
                Try adjusting your search or filters. New jobs are added every 6 hours.
              </p>
            </div>
          </div>
        )}
      </PubContainer>
    </section>
  );
}
