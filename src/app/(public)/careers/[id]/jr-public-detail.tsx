"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  MapPin,
  Clock,
  Briefcase,
  Users,
  LinkIcon,
  Check,
} from "lucide-react";
import { PubContainer } from "@/components/public/ui/pub-container";
import { PubBadge } from "@/components/public/ui/pub-badge";
import { PubLinkButton } from "@/components/public/ui/pub-button";
import { cn } from "@/lib/utils";
import type { PublicJR } from "@/lib/public-types";

export function JRPublicDetail({ jr }: { jr: PublicJR }) {
  const [copied, setCopied] = useState(false);

  const mandatoryTechs = jr.mandatory_technologies
    ? jr.mandatory_technologies
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const optionalTechs = jr.optional_technologies
    ? jr.optional_technologies
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const locations = [jr.preferred_cities, jr.preferred_countries]
    .filter(Boolean)
    .join(", ");

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: do nothing if clipboard API not available
    }
  };

  return (
    <section className="min-h-screen py-24 lg:py-32">
      <PubContainer size="md">
        {/* Back link */}
        <Link
          href="/careers"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-100 transition-colors mb-10"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to all positions
        </Link>

        {/* Hero area */}
        <div className="mb-12">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-zinc-100">
            {jr.position_name_text || "Open Position"}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-5">
            {jr.engagement_type && (
              <PubBadge variant="outline">{jr.engagement_type}</PubBadge>
            )}
            {jr.hiring_industry_type && (
              <PubBadge variant="outline">{jr.hiring_industry_type}</PubBadge>
            )}
            {jr.num_open_positions != null && jr.num_open_positions > 0 && (
              <PubBadge variant="glow">
                {jr.num_open_positions} open position
                {jr.num_open_positions !== 1 ? "s" : ""}
              </PubBadge>
            )}
          </div>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left column - 2/3 */}
          <div className="lg:col-span-2 space-y-10">
            {/* Requirements */}
            <div>
              <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-4">
                Requirements
              </h2>
              <div className="lux-surface rounded-2xl p-6 space-y-4">
                {jr.min_years_exp != null && (
                  <div className="flex items-center gap-3 text-sm">
                    <Clock className="h-4 w-4 text-zinc-500 shrink-0" />
                    <div>
                      <p className="text-zinc-500 text-xs">Minimum Experience</p>
                      <p className="text-zinc-200">{jr.min_years_exp}+ years</p>
                    </div>
                  </div>
                )}
                {jr.comp_range && (
                  <div className="flex items-center gap-3 text-sm">
                    <Briefcase className="h-4 w-4 text-zinc-500 shrink-0" />
                    <div>
                      <p className="text-zinc-500 text-xs">Compensation Range</p>
                      <p className="text-zinc-200">{jr.comp_range}</p>
                    </div>
                  </div>
                )}
                {locations && (
                  <div className="flex items-center gap-3 text-sm">
                    <MapPin className="h-4 w-4 text-zinc-500 shrink-0" />
                    <div>
                      <p className="text-zinc-500 text-xs">Preferred Locations</p>
                      <p className="text-zinc-200">{locations}</p>
                    </div>
                  </div>
                )}
                {jr.engagement_type && (
                  <div className="flex items-center gap-3 text-sm">
                    <Users className="h-4 w-4 text-zinc-500 shrink-0" />
                    <div>
                      <p className="text-zinc-500 text-xs">Engagement Type</p>
                      <p className="text-zinc-200">{jr.engagement_type}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Technologies */}
            {(mandatoryTechs.length > 0 || optionalTechs.length > 0) && (
              <div>
                <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-4">
                  Technologies
                </h2>
                <div className="space-y-5">
                  {mandatoryTechs.length > 0 && (
                    <div>
                      <p className="text-sm text-zinc-400 mb-2">Required:</p>
                      <div className="flex flex-wrap gap-2">
                        {mandatoryTechs.map((tech) => (
                          <PubBadge key={tech} variant="glow">
                            {tech}
                          </PubBadge>
                        ))}
                      </div>
                    </div>
                  )}
                  {optionalTechs.length > 0 && (
                    <div>
                      <p className="text-sm text-zinc-400 mb-2">Nice to have:</p>
                      <div className="flex flex-wrap gap-2">
                        {optionalTechs.map((tech) => (
                          <PubBadge key={tech} variant="default">
                            {tech}
                          </PubBadge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Job Description */}
            {jr.jd_details && (
              <div>
                <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-4">
                  Job Description
                </h2>
                <div className="lux-surface rounded-2xl p-6">
                  <p className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">
                    {jr.jd_details}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right column - 1/3 */}
          <div className="lg:col-span-1">
            <div className="lux-surface rounded-2xl p-6 sticky top-24 space-y-5">
              <h3 className="text-lg font-semibold text-zinc-100">
                Interested?
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Submit your application and we&apos;ll get back to you.
              </p>
              <PubLinkButton
                href={`/careers/${jr.id}/apply`}
                variant="primary"
                size="lg"
                className="w-full"
              >
                Apply for this Position
              </PubLinkButton>

              {/* Share row */}
              <div className="pt-3 border-t border-zinc-800">
                <p className="text-xs text-zinc-500 mb-2">Share this position</p>
                <button
                  onClick={handleCopyLink}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-all",
                    "bg-zinc-900/70 border border-zinc-700 hover:border-zinc-600 text-zinc-300 hover:text-zinc-100"
                  )}
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Link copied!
                    </>
                  ) : (
                    <>
                      <LinkIcon className="h-3.5 w-3.5" />
                      Copy link
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </PubContainer>
    </section>
  );
}
