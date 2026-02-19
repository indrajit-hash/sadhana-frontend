"use client";

import { useState, useRef, useCallback } from "react";
import Link from "next/link";
import { Search, Briefcase, MapPin, Clock, Users } from "lucide-react";
import { PubContainer } from "@/components/public/ui/pub-container";
import { PubBadge } from "@/components/public/ui/pub-badge";
import type { PublicJR } from "@/lib/public-types";
import { decodeHtmlEntities } from "@/lib/utils";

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

export function CareersClient({ jobs }: { jobs: PublicJR[] }) {
  const [search, setSearch] = useState("");
  const [filtered, setFiltered] = useState<PublicJR[]>(jobs);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const handleSearch = useCallback(
    (value: string) => {
      setSearch(value);

      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      debounceRef.current = setTimeout(() => {
        const q = value.toLowerCase().trim();
        if (!q) {
          setFiltered(jobs);
          return;
        }
        setFiltered(
          jobs.filter((job) => {
            const haystack = [
              job.position_name_text,
              job.mandatory_technologies,
              job.optional_technologies,
              job.preferred_cities,
              job.preferred_countries,
              job.engagement_type,
              job.hiring_industry_type,
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase();
            return q.split(/\s+/).every((term) => haystack.includes(term));
          })
        );
      }, 250);
    },
    [jobs]
  );

  return (
    <section className="min-h-screen py-24 lg:py-32">
      <PubContainer size="lg">
        {/* Hero */}
        <div className="text-center mb-16">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight">
            Join Our <span className="gradient-text">Talent Network</span>
          </h1>
          <p
            className="mt-4 text-lg max-w-2xl mx-auto"
            style={{ color: "var(--pub-fg-muted)" }}
          >
            Browse open positions and find your next opportunity
          </p>
        </div>

        {/* Search + count */}
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-10">
          <div className="relative w-full sm:max-w-md">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4"
              style={{ color: "var(--pub-fg-subtle)" }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search by position, tech, or location..."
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
            open position{filtered.length !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((job) => {
              const mandatoryTechs = job.mandatory_technologies
                ? job.mandatory_technologies
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean)
                : [];
              const visibleTechs = mandatoryTechs.slice(0, 5);
              const remaining = mandatoryTechs.length - 5;

              const locations = [job.preferred_cities, job.preferred_countries]
                .filter(Boolean)
                .join(", ");

              return (
                <Link
                  key={job.id}
                  href={`/careers/${job.id}`}
                  className="lux-card rounded-2xl p-6 block group"
                >
                  {/* Title */}
                  <h2
                    className="text-lg font-semibold transition-colors"
                    style={{ color: "var(--pub-fg)" }}
                  >
                    {decodeHtmlEntities(job.position_name_text || "Open Position")}
                  </h2>

                  {/* Badges row */}
                  <div className="flex flex-wrap gap-2 mt-3">
                    {job.engagement_type && (
                      <PubBadge variant="outline">{job.engagement_type}</PubBadge>
                    )}
                    {job.hiring_industry_type && (
                      <PubBadge variant="outline">{job.hiring_industry_type}</PubBadge>
                    )}
                  </div>

                  {/* Info row */}
                  <div
                    className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-4 text-sm"
                    style={{ color: "var(--pub-fg-muted)" }}
                  >
                    {job.min_years_exp != null && (
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {job.min_years_exp}+ years
                      </span>
                    )}
                    {job.comp_range && (
                      <span className="flex items-center gap-1.5">
                        <Briefcase className="h-3.5 w-3.5" />
                        {job.comp_range}
                      </span>
                    )}
                    {locations && (
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {locations}
                      </span>
                    )}
                  </div>

                  {/* Tech stack */}
                  {visibleTechs.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {visibleTechs.map((tech) => (
                        <PubBadge key={tech} variant="glow">
                          {tech}
                        </PubBadge>
                      ))}
                      {remaining > 0 && (
                        <PubBadge variant="default">+{remaining} more</PubBadge>
                      )}
                    </div>
                  )}

                  {/* Footer: positions + time */}
                  <div
                    className="flex items-center justify-between mt-5 pt-4 border-t"
                    style={{ borderColor: "var(--pub-border)" }}
                  >
                    {job.num_open_positions != null && job.num_open_positions > 0 && (
                      <span
                        className="flex items-center gap-1.5 text-sm"
                        style={{ color: "var(--pub-fg-muted)" }}
                      >
                        <Users className="h-3.5 w-3.5" />
                        {job.num_open_positions} position
                        {job.num_open_positions !== 1 ? "s" : ""}
                      </span>
                    )}
                    {job.created_at && (
                      <span
                        className="text-xs ml-auto"
                        style={{ color: "var(--pub-fg-subtle)" }}
                      >
                        {timeAgo(job.created_at)}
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
                No open positions right now
              </h3>
              <p
                className="mt-2 text-sm"
                style={{ color: "var(--pub-fg-subtle)" }}
              >
                Check back soon! We regularly post new opportunities.
              </p>
            </div>
          </div>
        )}
      </PubContainer>
    </section>
  );
}
