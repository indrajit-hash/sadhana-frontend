"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  ExternalLink,
  FileText,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InlineEdit } from "@/components/ui/inline-edit";
import { getStageForStatus, getStageName } from "@/lib/types";
import type { Candidate, CandidateLookupData, PipelineStage } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

const supabase = createClient();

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

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 mt-1">
      {children}
    </h3>
  );
}

function SectionCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-lg border border-border bg-card p-4 ${className ?? ""}`}>
      {children}
    </div>
  );
}

function isValidUrl(s: string | null | undefined): boolean {
  if (!s) return false;
  return s.startsWith("http://") || s.startsWith("https://");
}

export function CandidateDetail({
  candidate: initialCandidate,
  technologies,
  lookups,
}: {
  candidate: Candidate;
  technologies: Tech[];
  lookups: CandidateLookupData;
}) {
  const [c, setC] = useState<Candidate>(initialCandidate);

  const stage = getStageForStatus(c.general_status);
  const name = c.full_name || c.first_name || c.email || "Unknown";

  const isCnx = c.suitable_for_jr?.toUpperCase().includes("CNX") ?? false;
  const showItField =
    (c.tech_stack != null && c.tech_stack.trim().length > 0) ||
    (c.service_product_exp_check != null && c.service_product_exp_check.trim().length > 0);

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

  const handleFieldSave = async (
    fieldName: string,
    value: string | number | boolean | null
  ): Promise<boolean> => {
    const prev = c[fieldName as keyof Candidate];
    setC((cur) => ({ ...cur, [fieldName]: value }));
    const { error } = await supabase
      .from("candidates")
      .update({ [fieldName]: value })
      .eq("id", c.id);
    if (error) {
      setC((cur) => ({ ...cur, [fieldName]: prev }));
      toast.error("Failed to update");
      return false;
    }
    toast.success("Updated");
    return true;
  };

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
        <Badge variant="outline" className={`${STAGE_COLORS[stage]}`}>
          {c.general_status || getStageName(stage)}
        </Badge>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <div className="mx-auto max-w-5xl px-6 py-6">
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

            {/* ─── Overview Tab ─── */}
            <TabsContent value="overview" className="mt-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* Left column */}
                <div className="space-y-4">
                  {/* Personal Info */}
                  <SectionHeader>Personal Info</SectionHeader>
                  <SectionCard>
                    <InlineEdit type="text" label="Full Name" fieldName="full_name" value={c.full_name} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="First Name" fieldName="first_name" value={c.first_name} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="Email" fieldName="email" value={c.email} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="Phone" fieldName="phone" value={c.phone} onSave={handleFieldSave} />
                    <InlineEdit type="date" label="Date of Birth" fieldName="dob" value={c.dob} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="City" fieldName="city_of_residence" value={c.city_of_residence} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="Country" fieldName="country_of_residence" value={c.country_of_residence} onSave={handleFieldSave} />
                    <InlineEdit type="boolean" label="Ready to Relocate" fieldName="ready_to_relocate" value={c.ready_to_relocate} onSave={handleFieldSave} />
                    <InlineEdit type="boolean" label="US Work Permit" fieldName="work_permit_usa" value={c.work_permit_usa} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="Highest Qualification" fieldName="highest_qualification" value={c.highest_qualification} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="Education Details" fieldName="educational_qualification" value={c.educational_qualification} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="Languages" fieldName="languages_known" value={c.languages_known} onSave={handleFieldSave} />
                  </SectionCard>

                  {/* Professional */}
                  <SectionHeader>Professional</SectionHeader>
                  <SectionCard>
                    <InlineEdit type="number" label="Years Experience" fieldName="years_experience" value={c.years_experience} onSave={handleFieldSave} />
                    <InlineEdit type="number" label="Current CTC (LPA)" fieldName="current_ctc_lpa" value={c.current_ctc_lpa} onSave={handleFieldSave} />
                    <InlineEdit type="number" label="Expected CTC (LPA)" fieldName="expected_ctc_lpa" value={c.expected_ctc_lpa} onSave={handleFieldSave} />
                    <InlineEdit type="number" label="Current CTC (USD)" fieldName="current_ctc_usd" value={c.current_ctc_usd} onSave={handleFieldSave} />
                    <InlineEdit type="number" label="Hourly Rate (USD)" fieldName="hourly_rate_usd" value={c.hourly_rate_usd} onSave={handleFieldSave} />
                    <InlineEdit type="number" label="Notice Period (days)" fieldName="notice_period_days" value={c.notice_period_days} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="Shift Timings" fieldName="shift_timings" value={c.shift_timings} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="Career Gap" fieldName="career_gap_check" value={c.career_gap_check} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="General Status" fieldName="general_status" value={c.general_status} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="Source" fieldName="source_name" value={c.source_name} onSave={handleFieldSave} />
                  </SectionCard>

                  {/* Financial & Closure */}
                  <SectionHeader>Financial &amp; Closure</SectionHeader>
                  <SectionCard>
                    <InlineEdit type="date" label="Date of Joining" fieldName="date_of_joining" value={c.date_of_joining} onSave={handleFieldSave} />
                    <InlineEdit type="number" label="Final Joining CTC (LPA)" fieldName="final_joining_ctc" value={c.final_joining_ctc} onSave={handleFieldSave} />
                    <InlineEdit type="date" label="Closure Date" fieldName="closure_date" value={c.closure_date} onSave={handleFieldSave} />
                    <InlineEdit type="number" label="Revenue per Candidate" fieldName="revenue_per_candidate" value={c.revenue_per_candidate} onSave={handleFieldSave} />
                  </SectionCard>

                  {/* About & Motivation */}
                  <SectionHeader>About</SectionHeader>
                  <SectionCard>
                    <InlineEdit type="textarea" label="About Self" fieldName="about_self" value={c.about_self} onSave={handleFieldSave} />
                    <InlineEdit type="textarea" label="Motivation to Change" fieldName="motivation_to_change" value={c.motivation_to_change} onSave={handleFieldSave} />
                  </SectionCard>
                </div>

                {/* Right column */}
                <div className="space-y-4">
                  {/* Sourcing & Pipeline */}
                  <SectionHeader>Sourcing &amp; Pipeline</SectionHeader>
                  <SectionCard>
                    <InlineEdit type="text" label="Suitable for JR" fieldName="suitable_for_jr" value={c.suitable_for_jr} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="Suitable for Client" fieldName="suitable_for_client" value={c.suitable_for_client} onSave={handleFieldSave} />
                    <InlineEdit type="select" label="Sourcer" fieldName="sourcer_id" value={c.sourcer_id} options={lookups.teamMembers} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="Sourcing Credit" fieldName="sourcing_credit" value={c.sourcing_credit} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="End User Client" fieldName="end_user_client" value={c.end_user_client} onSave={handleFieldSave} readOnly />
                    <InlineEdit type="text" label="Client POC" fieldName="client_poc" value={c.client_poc} onSave={handleFieldSave} readOnly />
                    <InlineEdit type="text" label="Position Name" fieldName="position_name" value={c.position_name} onSave={handleFieldSave} readOnly />
                    <InlineEdit type="text" label="JR Status" fieldName="jr_status" value={c.jr_status} onSave={handleFieldSave} readOnly />
                  </SectionCard>

                  {/* Interview & Assessment */}
                  <SectionHeader>Interview &amp; Assessment</SectionHeader>
                  <SectionCard>
                    <InlineEdit type="text" label="General Interview Score" fieldName="general_interview_score" value={c.general_interview_score} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="JR-Specific Interview Score" fieldName="jr_specific_interview_score" value={c.jr_specific_interview_score} onSave={handleFieldSave} />
                    <InlineEdit type="url" label="Interview Recording" fieldName="interview_recording_url" value={c.interview_recording_url} onSave={handleFieldSave} />
                    <InlineEdit type="url" label="Culture Screen Recording" fieldName="culture_screen_recording" value={c.culture_screen_recording} onSave={handleFieldSave} />
                  </SectionCard>

                  {/* Technologies */}
                  <SectionHeader>Technologies ({technologies.length})</SectionHeader>
                  {Object.keys(techByCategory).length > 0 ? (
                    <div className="space-y-4">
                      {Object.entries(techByCategory).map(([cat, techs]) => (
                        <div key={cat}>
                          <p className="text-xs text-muted-foreground mb-1.5">{cat}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {techs.map((t) => (
                              <Badge key={t} variant="secondary" className="text-xs">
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
                          <Badge key={t} variant="secondary" className="text-xs">
                            {t}
                          </Badge>
                        ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No technologies listed</p>
                  )}

                  {/* IT/Tech conditional field */}
                  {showItField && (
                    <>
                      <SectionHeader>IT / Tech Assessment</SectionHeader>
                      <SectionCard>
                        <InlineEdit type="text" label="Service/Product Exp Check" fieldName="service_product_exp_check" value={c.service_product_exp_check} onSave={handleFieldSave} />
                      </SectionCard>
                    </>
                  )}

                  {/* Links */}
                  <SectionHeader>Links</SectionHeader>
                  <SectionCard>
                    <InlineEdit type="url" label="LinkedIn" fieldName="linkedin_url" value={c.linkedin_url} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="GitHub ID" fieldName="github_id" value={c.github_id} onSave={handleFieldSave} />
                    <InlineEdit type="url" label="Work Samples" fieldName="work_samples_url" value={c.work_samples_url} onSave={handleFieldSave} />
                    <InlineEdit type="url" label="WhatsApp" fieldName="whatsapp_link" value={c.whatsapp_link} onSave={handleFieldSave} />
                    <InlineEdit type="url" label="Offer Letter" fieldName="offer_letter_url" value={c.offer_letter_url} onSave={handleFieldSave} />
                  </SectionCard>
                </div>
              </div>

              {/* CNX Section — conditional, full width */}
              {isCnx && (
                <div className="mt-6">
                  <SectionHeader>Concentrix (CNX)</SectionHeader>
                  <SectionCard>
                    <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
                      <div>
                        <InlineEdit type="text" label="CNX Sourcing Status" fieldName="cnx_sourcing_status" value={c.cnx_sourcing_status} onSave={handleFieldSave} />
                        <InlineEdit type="url" label="CNX Form Screenshots" fieldName="cnx_form_screenshots" value={c.cnx_form_screenshots} onSave={handleFieldSave} />
                        <InlineEdit type="url" label="CNX AMCAT Screenshot" fieldName="cnx_amcat_screenshot" value={c.cnx_amcat_screenshot} onSave={handleFieldSave} />
                      </div>
                      <div>
                        <InlineEdit type="text" label="CNX Comp Grade" fieldName="cnx_comp_grade" value={c.cnx_comp_grade} onSave={handleFieldSave} readOnly />
                        <InlineEdit type="text" label="CNX Requisition ID" fieldName="cnx_requisition_id" value={c.cnx_requisition_id} onSave={handleFieldSave} readOnly />
                        <InlineEdit type="text" label="CNX Recruiter" fieldName="cnx_recruiter" value={c.cnx_recruiter} onSave={handleFieldSave} readOnly />
                        <InlineEdit type="text" label="CNX Pseudo Client" fieldName="cnx_pseudo_client" value={c.cnx_pseudo_client} onSave={handleFieldSave} readOnly />
                        <InlineEdit type="text" label="CNX Job Function" fieldName="cnx_job_function" value={c.cnx_job_function} onSave={handleFieldSave} readOnly />
                        <InlineEdit type="url" label="CNX Workday Link" fieldName="cnx_workday_link" value={c.cnx_workday_link} onSave={handleFieldSave} readOnly />
                      </div>
                    </div>
                  </SectionCard>
                </div>
              )}

              {/* Metadata */}
              <div className="mt-6 flex items-center gap-6 text-xs text-muted-foreground">
                <span>
                  Created:{" "}
                  {c.created_at
                    ? new Date(c.created_at).toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })
                    : "—"}
                </span>
                <span>
                  Updated:{" "}
                  {c.updated_at
                    ? new Date(c.updated_at).toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })
                    : "—"}
                </span>
              </div>
            </TabsContent>

            {/* ─── Experience Tab ─── */}
            <TabsContent value="experience" className="mt-6">
              <SectionCard>
                <InlineEdit
                  type="textarea"
                  label="Previous Work Experience"
                  fieldName="previous_work_exp"
                  value={c.previous_work_exp}
                  onSave={handleFieldSave}
                />
              </SectionCard>
            </TabsContent>

            {/* ─── Notes Tab ─── */}
            <TabsContent value="notes" className="mt-6">
              <div className="space-y-4">
                <SectionCard>
                  <InlineEdit type="textarea" label="Airful Notes" fieldName="airful_notes" value={c.airful_notes} onSave={handleFieldSave} />
                </SectionCard>
                <SectionCard>
                  <InlineEdit type="textarea" label="Sourcer Notes" fieldName="sourcer_notes" value={c.sourcer_notes} onSave={handleFieldSave} />
                </SectionCard>
                <SectionCard>
                  <InlineEdit type="textarea" label="Comments" fieldName="comments" value={c.comments} onSave={handleFieldSave} />
                </SectionCard>
                <SectionCard>
                  <InlineEdit type="textarea" label="Client Realtime Feedback" fieldName="client_realtime_feedback" value={c.client_realtime_feedback} onSave={handleFieldSave} />
                </SectionCard>
                <SectionCard>
                  <InlineEdit type="textarea" label="Airful Realtime Updates" fieldName="af_realtime_updates" value={c.af_realtime_updates} onSave={handleFieldSave} />
                </SectionCard>
              </div>
            </TabsContent>

            {/* ─── Resume Tab ─── */}
            <TabsContent value="resume" className="mt-6">
              {c.resume_text ? (
                <div className="space-y-4">
                  {isValidUrl(c.resume_url) && (
                    <div>
                      <Button variant="outline" size="sm" asChild>
                        <a
                          href={c.resume_url!}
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
                        href={c.resume_url!}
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
