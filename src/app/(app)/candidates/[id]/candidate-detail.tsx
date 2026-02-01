"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Clock,
  ExternalLink,
  Briefcase,
  GraduationCap,
  Globe,
  FileText,
  Download,
  Linkedin,
  Github,
  IndianRupee,
  Calendar,
  Edit,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getStageForStatus, getStageName } from "@/lib/types";
import type { PipelineStage } from "@/lib/types";

const STAGE_COLORS: Record<PipelineStage, string> = {
  new: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  screening: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  testing: "bg-purple-500/15 text-purple-400 border-purple-500/20",
  interview: "bg-cyan-500/15 text-cyan-400 border-cyan-500/20",
  offer: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  closed: "bg-green-500/15 text-green-300 border-green-500/20",
  rejected: "bg-red-500/15 text-red-400 border-red-500/20",
};

interface Tech {
  name: string;
  category: string | null;
}

function InfoRow({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | null | undefined;
  href?: string;
}) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-primary hover:underline flex items-center gap-1"
          >
            {value}
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : (
          <p className="text-sm text-foreground">{value}</p>
        )}
      </div>
    </div>
  );
}

function isValidUrl(s: string | null | undefined): boolean {
  if (!s) return false;
  return s.startsWith("http://") || s.startsWith("https://");
}

export function CandidateDetail({
  candidate: c,
  technologies,
}: {
  candidate: any;
  technologies: Tech[];
}) {
  const stage = getStageForStatus(c.general_status);
  const name = c.full_name || c.first_name || c.email || "Unknown";

  // Group technologies by category
  const techByCategory = technologies.reduce(
    (acc: Record<string, string[]>, t) => {
      const cat = t.category || "Other";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(t.name);
      return acc;
    },
    {}
  );

  return (
    <div className="flex h-full flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-3 border-b border-border px-6 py-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/candidates">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back
          </Link>
        </Button>
        <Separator orientation="vertical" className="h-5" />
        <div className="flex-1 min-w-0">
          <h1 className="text-base font-semibold truncate">{name}</h1>
        </div>
        <Badge
          variant="outline"
          className={`${STAGE_COLORS[stage]}`}
        >
          {c.general_status || getStageName(stage)}
        </Badge>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <div className="mx-auto max-w-4xl px-6 py-6">
          {/* Profile header */}
          <div className="flex items-start gap-5 mb-6">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-lg font-bold text-primary">
              {name
                .split(" ")
                .map((w: string) => w[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-semibold">{name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {c.email && (
                  <a
                    href={`mailto:${c.email}`}
                    className="flex items-center gap-1 hover:text-foreground"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {c.email}
                  </a>
                )}
                {c.phone && (
                  <a
                    href={`tel:${c.phone}`}
                    className="flex items-center gap-1 hover:text-foreground"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    {c.phone}
                  </a>
                )}
                {c.city_of_residence && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {[c.city_of_residence, c.country_of_residence]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                )}
              </div>
            </div>
          </div>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="w-full justify-start bg-transparent border-b border-border rounded-none h-auto p-0 gap-6">
              <TabsTrigger
                value="overview"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 pb-3"
              >
                Overview
              </TabsTrigger>
              <TabsTrigger
                value="experience"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 pb-3"
              >
                Experience
              </TabsTrigger>
              <TabsTrigger
                value="notes"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 pb-3"
              >
                Notes
              </TabsTrigger>
              <TabsTrigger
                value="resume"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 pb-3"
              >
                Resume
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* Left column — Info */}
                <div className="space-y-1">
                  <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
                    Details
                  </h3>
                  <div className="rounded-lg border border-border bg-card p-4 space-y-0.5">
                    <InfoRow
                      icon={Clock}
                      label="Experience"
                      value={
                        c.years_experience
                          ? `${c.years_experience} years`
                          : null
                      }
                    />
                    <InfoRow
                      icon={IndianRupee}
                      label="Current CTC"
                      value={
                        c.current_ctc_lpa
                          ? `${c.current_ctc_lpa} LPA`
                          : null
                      }
                    />
                    <InfoRow
                      icon={IndianRupee}
                      label="Expected CTC"
                      value={
                        c.expected_ctc_lpa
                          ? `${c.expected_ctc_lpa} LPA`
                          : null
                      }
                    />
                    <InfoRow
                      icon={Calendar}
                      label="Notice Period"
                      value={
                        c.notice_period_days
                          ? `${c.notice_period_days} days`
                          : null
                      }
                    />
                    <InfoRow
                      icon={GraduationCap}
                      label="Education"
                      value={c.highest_qualification}
                    />
                    <InfoRow
                      icon={Globe}
                      label="Languages"
                      value={c.languages_known}
                    />
                    <InfoRow
                      icon={Briefcase}
                      label="Source"
                      value={c.source_name}
                    />
                    <InfoRow
                      icon={Briefcase}
                      label="Suitable for JR"
                      value={c.suitable_for_jr}
                    />
                    <InfoRow
                      icon={Briefcase}
                      label="Suitable for Client"
                      value={c.suitable_for_client}
                    />
                  </div>

                  {/* Links */}
                  <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3 mt-6">
                    Links
                  </h3>
                  <div className="rounded-lg border border-border bg-card p-4 space-y-0.5">
                    <InfoRow
                      icon={Linkedin}
                      label="LinkedIn"
                      value={c.linkedin_url ? "Profile" : null}
                      href={c.linkedin_url}
                    />
                    <InfoRow
                      icon={Github}
                      label="GitHub"
                      value={c.github_id ? c.github_id : null}
                      href={
                        c.github_id
                          ? `https://github.com/${c.github_id}`
                          : undefined
                      }
                    />
                    <InfoRow
                      icon={FileText}
                      label="Resume"
                      value={
                        isValidUrl(c.resume_url)
                          ? "Download"
                          : c.resume_url
                            ? c.resume_url
                            : null
                      }
                      href={isValidUrl(c.resume_url) ? c.resume_url : undefined}
                    />
                  </div>
                </div>

                {/* Right column — Technologies */}
                <div>
                  <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
                    Technologies ({technologies.length})
                  </h3>
                  {Object.keys(techByCategory).length > 0 ? (
                    <div className="space-y-4">
                      {Object.entries(techByCategory).map(([cat, techs]) => (
                        <div key={cat}>
                          <p className="text-xs text-muted-foreground mb-1.5">
                            {cat}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {techs.map((t) => (
                              <Badge
                                key={t}
                                variant="secondary"
                                className="text-xs"
                              >
                                {t}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : c.tech_stack ? (
                    <div className="flex flex-wrap gap-1.5">
                      {c.tech_stack
                        .split(",")
                        .map((s: string) => s.trim())
                        .filter((s: string) => s.length > 0 && s.length < 50)
                        .slice(0, 20)
                        .map((t: string) => (
                          <Badge
                            key={t}
                            variant="secondary"
                            className="text-xs"
                          >
                            {t}
                          </Badge>
                        ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No technologies listed
                    </p>
                  )}

                  {/* About */}
                  {c.about_self && (
                    <>
                      <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3 mt-6">
                        About
                      </h3>
                      <div className="rounded-lg border border-border bg-card p-4">
                        <p className="text-sm text-foreground/80 whitespace-pre-wrap">
                          {c.about_self}
                        </p>
                      </div>
                    </>
                  )}

                  {/* Motivation */}
                  {c.motivation_to_change && (
                    <>
                      <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3 mt-6">
                        Motivation to Change
                      </h3>
                      <div className="rounded-lg border border-border bg-card p-4">
                        <p className="text-sm text-foreground/80 whitespace-pre-wrap">
                          {c.motivation_to_change}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="experience" className="mt-6">
              {c.previous_work_exp ? (
                <div className="rounded-lg border border-border bg-card p-4">
                  <p className="text-sm text-foreground/80 whitespace-pre-wrap">
                    {c.previous_work_exp}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground py-8 text-center">
                  No work experience recorded
                </p>
              )}
            </TabsContent>

            <TabsContent value="notes" className="mt-6">
              <div className="space-y-4">
                {[
                  { label: "Airful Notes", value: c.airful_notes },
                  { label: "Sourcer Notes", value: c.sourcer_notes },
                  { label: "Comments", value: c.comments },
                  {
                    label: "Client Feedback",
                    value: c.client_realtime_feedback,
                  },
                  {
                    label: "Realtime Updates",
                    value: c.af_realtime_updates,
                  },
                ]
                  .filter((n) => n.value)
                  .map((note) => (
                    <div key={note.label}>
                      <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
                        {note.label}
                      </h4>
                      <div className="rounded-lg border border-border bg-card p-4">
                        <p className="text-sm text-foreground/80 whitespace-pre-wrap">
                          {note.value}
                        </p>
                      </div>
                    </div>
                  ))}
                {![
                  c.airful_notes,
                  c.sourcer_notes,
                  c.comments,
                  c.client_realtime_feedback,
                  c.af_realtime_updates,
                ].some(Boolean) && (
                  <p className="text-sm text-muted-foreground py-8 text-center">
                    No notes recorded
                  </p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="resume" className="mt-6">
              {c.resume_text ? (
                <div className="space-y-4">
                  {isValidUrl(c.resume_url) && (
                    <div>
                      <Button variant="outline" size="sm" asChild>
                        <a
                          href={c.resume_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Download className="mr-1.5 h-3.5 w-3.5" />
                          Download Original
                        </a>
                      </Button>
                    </div>
                  )}
                  <div className="rounded-lg border border-border bg-card p-4">
                    <p className="text-sm text-foreground/80 whitespace-pre-wrap leading-relaxed">
                      {c.resume_text}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <FileText className="mb-3 h-8 w-8" />
                  {c.resume_url && !isValidUrl(c.resume_url) ? (
                    <>
                      <p className="text-sm">Resume file not available for download</p>
                      <p className="text-xs mt-1 text-muted-foreground/60">
                        Original file: {c.resume_url}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm">No resume uploaded</p>
                  )}
                  {isValidUrl(c.resume_url) && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      asChild
                    >
                      <a
                        href={c.resume_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Download className="mr-1.5 h-3.5 w-3.5" />
                        Download File
                      </a>
                    </Button>
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
