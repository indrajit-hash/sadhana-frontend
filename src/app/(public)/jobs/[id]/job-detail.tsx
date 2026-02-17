"use client";

import { useState } from "react";

import {

  MapPin,
  Globe,
  Briefcase,
  ExternalLink,
  LinkIcon,
  Check,
  DollarSign,
} from "lucide-react";
import { PubContainer } from "@/components/public/ui/pub-container";
import { PubBadge } from "@/components/public/ui/pub-badge";
import type { ExternalJob } from "@/lib/external-job-types";
import { SOURCE_LABELS } from "@/lib/external-job-types";

function formatSalary(min: number | null, max: number | null, currency: string | null): string | null {
  if (!min && !max) return null;
  const c = currency || "USD";
  const fmt = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));
  if (min && max) return `${c} ${fmt(min)} – ${fmt(max)}`;
  if (min) return `${c} ${fmt(min)}+`;
  if (max) return `Up to ${c} ${fmt(max)}`;
  return null;
}

export function JobDetail({ job, descriptionHtml }: { job: ExternalJob; descriptionHtml: string | null }) {
  const [copied, setCopied] = useState(false);

  const salary = formatSalary(job.salary_min, job.salary_max, job.salary_currency);
  const tags = job.tags || [];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API not available
    }
  };

  return (
    <section className="min-h-screen py-24 lg:py-32">
      <PubContainer size="md">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left: Main content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Title */}
            <div>
              <h1
                className="text-3xl sm:text-4xl font-bold tracking-tight"
                style={{ color: "var(--pub-fg)" }}
              >
                {job.title}
              </h1>
              {job.company && (
                <p
                  className="text-lg mt-2"
                  style={{ color: "var(--pub-fg-muted)" }}
                >
                  {job.company}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-4">
                {job.job_type && (
                  <PubBadge variant="outline">{job.job_type}</PubBadge>
                )}
                {job.is_remote && (
                  <PubBadge variant="glow">Remote</PubBadge>
                )}
                {job.category && (
                  <PubBadge variant="outline">{job.category}</PubBadge>
                )}
                {job.experience_level && (
                  <PubBadge variant="outline">{job.experience_level}</PubBadge>
                )}
              </div>
            </div>

            {/* Details row */}
            <div
              className="lux-surface rounded-xl p-5 flex flex-wrap gap-x-6 gap-y-3 text-sm"
              style={{ color: "var(--pub-fg-muted)" }}
            >
              {job.location && (
                <span className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" style={{ color: "var(--pub-accent)" }} />
                  {job.location}
                </span>
              )}
              {job.is_remote && (
                <span className="flex items-center gap-2">
                  <Globe className="h-4 w-4" style={{ color: "var(--pub-accent)" }} />
                  Remote
                </span>
              )}
              {job.job_type && (
                <span className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4" style={{ color: "var(--pub-accent)" }} />
                  {job.job_type}
                </span>
              )}
              {salary && (
                <span className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" style={{ color: "var(--pub-accent)" }} />
                  {salary}
                </span>
              )}
            </div>

            {/* Technologies */}
            {tags.length > 0 && (
              <div>
                <h2
                  className="text-sm font-semibold uppercase tracking-wider mb-3"
                  style={{ color: "var(--pub-fg-subtle)" }}
                >
                  Technologies
                </h2>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <PubBadge key={tag} variant="glow">
                      {tag}
                    </PubBadge>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            {(descriptionHtml || job.description_plain) && (
              <div>
                <h2
                  className="text-sm font-semibold uppercase tracking-wider mb-3"
                  style={{ color: "var(--pub-fg-subtle)" }}
                >
                  Job Description
                </h2>
                {descriptionHtml ? (
                  <div
                    className="job-description text-sm leading-relaxed"
                    style={{ color: "var(--pub-fg-muted)" }}
                    dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                  />
                ) : (
                  <div
                    className="text-sm leading-relaxed whitespace-pre-wrap"
                    style={{ color: "var(--pub-fg-muted)" }}
                  >
                    {job.description_plain}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Sticky sidebar */}
          <div className="lg:col-span-1">
            <div className="lg:sticky lg:top-24 space-y-4">
              {/* Apply card */}
              <div className="lux-surface rounded-xl p-6">
                {job.apply_url && (
                  <a
                    href={job.apply_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold transition-colors"
                    style={{
                      backgroundColor: "var(--pub-accent)",
                      color: "var(--pub-accent-fg)",
                    }}
                  >
                    Apply for this position
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}

                {/* Share */}
                <button
                  onClick={handleCopyLink}
                  className="w-full mt-3 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-medium transition-colors cursor-pointer border"
                  style={{
                    borderColor: "var(--pub-border)",
                    color: "var(--pub-fg-muted)",
                  }}
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      Link copied!
                    </>
                  ) : (
                    <>
                      <LinkIcon className="h-4 w-4" />
                      Share this job
                    </>
                  )}
                </button>
              </div>

              {/* Source attribution */}
              <div
                className="lux-surface rounded-xl p-4 text-xs text-center"
                style={{ color: "var(--pub-fg-subtle)" }}
              >
                Sourced from{" "}
                {job.source_url ? (
                  <a
                    href={job.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium underline"
                    style={{ color: "var(--pub-accent)" }}
                  >
                    {SOURCE_LABELS[job.source]}
                  </a>
                ) : (
                  <span className="font-medium">{SOURCE_LABELS[job.source]}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </PubContainer>
    </section>
  );
}
