"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Users,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { InlineEdit } from "@/components/ui/inline-edit";
import { getStageForStatus, getStageName } from "@/lib/types";
import type { JobRequisition, JRLookupData, PipelineStage } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { ActivityTimeline, type ActivityLogEntry } from "@/components/activity-timeline";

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

export function JRDetail({
  jr: initialJr,
  taggedCandidates,
  activities,
  lookups,
}: {
  jr: JobRequisition;
  taggedCandidates: any[];
  activities: ActivityLogEntry[];
  lookups: JRLookupData;
}) {
  const [jr, setJr] = useState<JobRequisition>(initialJr);

  const handleFieldSave = async (
    fieldName: string,
    value: string | number | boolean | null
  ): Promise<boolean> => {
    const prev = jr[fieldName as keyof JobRequisition];
    setJr((cur) => ({ ...cur, [fieldName]: value }));
    const { error } = await supabase
      .from("job_requisitions")
      .update({ [fieldName]: value })
      .eq("id", jr.id);
    if (error) {
      setJr((cur) => ({ ...cur, [fieldName]: prev }));
      toast.error("Failed to update");
      return false;
    }
    toast.success("Updated");
    return true;
  };

  const isCnx = jr.jr_number?.toUpperCase().includes("CNX") ?? false;

  return (
    <div className="flex h-full flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-3 border-b border-border px-6 py-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/jrs">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back
          </Link>
        </Button>
        <Separator orientation="vertical" className="h-5" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm text-primary font-medium">
              {jr.jr_number || "No JR#"}
            </span>
            <span className="text-sm text-muted-foreground">&middot;</span>
            <h1 className="text-sm font-semibold tracking-tight truncate">
              {jr.position_name_text || "Open Position"}
            </h1>
          </div>
        </div>
        {jr.priority != null && jr.priority <= 2 && (
          <Badge
            variant="outline"
            className="bg-red-500/10 text-red-400 border-red-500/20"
          >
            <Target className="mr-1 h-3 w-3" />
            Priority {jr.priority}
          </Badge>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <div className="mx-auto max-w-5xl px-6 py-6">
          <Tabs defaultValue="details" className="w-full">
            <TabsList className="w-full justify-start bg-transparent border-b border-border rounded-none h-auto p-0 gap-6">
              <TabsTrigger
                value="details"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 pb-3"
              >
                Details
              </TabsTrigger>
              <TabsTrigger
                value="candidates"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 pb-3"
              >
                Candidates ({taggedCandidates.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="mt-6 space-y-6">
              {/* ── Core Info ── */}
              <div>
                <SectionHeader>Core Info</SectionHeader>
                <SectionCard>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                    <InlineEdit
                      type="text"
                      label="JR Number"
                      fieldName="jr_number"
                      value={jr.jr_number}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="text"
                      label="Position Name"
                      fieldName="position_name_text"
                      value={jr.position_name_text}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="select"
                      label="Status"
                      fieldName="status_id"
                      value={jr.status_id}
                      options={lookups.statuses}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="number"
                      label="Priority"
                      fieldName="priority"
                      value={jr.priority}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="text"
                      label="Engagement Type"
                      fieldName="engagement_type"
                      value={jr.engagement_type}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="text"
                      label="Nature of Work"
                      fieldName="nature_of_work"
                      value={jr.nature_of_work}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="text"
                      label="Hiring Industry"
                      fieldName="hiring_industry_type"
                      value={jr.hiring_industry_type}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="select"
                      label="Client"
                      fieldName="client_id"
                      value={jr.client_id}
                      options={lookups.clients}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="select"
                      label="End User Client"
                      fieldName="end_user_client_id"
                      value={jr.end_user_client_id}
                      options={lookups.endUserClients}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="select"
                      label="JR Lead"
                      fieldName="jr_lead_id"
                      value={jr.jr_lead_id}
                      options={lookups.teamMembers}
                      onSave={handleFieldSave}
                    />
                  </div>
                </SectionCard>
              </div>

              {/* ── Requirements + Technologies side by side ── */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Requirements */}
                <div>
                  <SectionHeader>Requirements</SectionHeader>
                  <SectionCard>
                    <InlineEdit
                      type="number"
                      label="Min Experience (years)"
                      fieldName="min_years_exp"
                      value={jr.min_years_exp}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="text"
                      label="Compensation Range"
                      fieldName="comp_range"
                      value={jr.comp_range}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="number"
                      label="Open Positions"
                      fieldName="num_open_positions"
                      value={jr.num_open_positions}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="text"
                      label="Preferred Cities"
                      fieldName="preferred_cities"
                      value={jr.preferred_cities}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="text"
                      label="Preferred Countries"
                      fieldName="preferred_countries"
                      value={jr.preferred_countries}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="date"
                      label="Target Closure Date"
                      fieldName="target_closure_date"
                      value={jr.target_closure_date}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="date"
                      label="Actual Closure Date"
                      fieldName="actual_closure_date"
                      value={jr.actual_closure_date}
                      onSave={handleFieldSave}
                    />
                  </SectionCard>
                </div>

                {/* Technologies */}
                <div>
                  <SectionHeader>Technologies &amp; Skills</SectionHeader>
                  <SectionCard>
                    <InlineEdit
                      type="text"
                      label="Mandatory Technologies"
                      fieldName="mandatory_technologies"
                      value={jr.mandatory_technologies}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="text"
                      label="Optional Technologies"
                      fieldName="optional_technologies"
                      value={jr.optional_technologies}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="textarea"
                      label="Mandatory Skills"
                      fieldName="mandatory_skills"
                      value={jr.mandatory_skills}
                      onSave={handleFieldSave}
                    />
                  </SectionCard>
                </div>
              </div>

              {/* ── Financial + Posting Status side by side ── */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Financial */}
                <div>
                  <SectionHeader>Financial</SectionHeader>
                  <SectionCard>
                    <InlineEdit
                      type="number"
                      label="Revenue Impact"
                      fieldName="revenue_impact"
                      value={jr.revenue_impact}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="number"
                      label="Est. Revenue per Candidate"
                      fieldName="est_revenue_per_candidate"
                      value={jr.est_revenue_per_candidate}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="number"
                      label="Est. Total Revenue"
                      fieldName="est_total_revenue"
                      value={jr.est_total_revenue}
                      onSave={handleFieldSave}
                    />
                  </SectionCard>
                </div>

                {/* Posting Status */}
                <div>
                  <SectionHeader>Posting Status</SectionHeader>
                  <SectionCard>
                    <InlineEdit
                      type="text"
                      label="Naukri Status"
                      fieldName="naukri_post_status"
                      value={jr.naukri_post_status}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="url"
                      label="Naukri Link"
                      fieldName="naukri_post_link"
                      value={jr.naukri_post_link}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="text"
                      label="LinkedIn Status"
                      fieldName="linkedin_post_status"
                      value={jr.linkedin_post_status}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="url"
                      label="LinkedIn Link"
                      fieldName="linkedin_post_link"
                      value={jr.linkedin_post_link}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="text"
                      label="Foundit Status"
                      fieldName="foundit_post_status"
                      value={jr.foundit_post_status}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="url"
                      label="Foundit Link"
                      fieldName="foundit_post_link"
                      value={jr.foundit_post_link}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="boolean"
                      label="Share with Partners"
                      fieldName="share_with_partners"
                      value={jr.share_with_partners}
                      onSave={handleFieldSave}
                    />
                    <InlineEdit
                      type="boolean"
                      label="Published on Website"
                      fieldName="published_on_website"
                      value={jr.published_on_website}
                      onSave={handleFieldSave}
                    />
                  </SectionCard>
                </div>
              </div>

              {/* ── Concentrix (conditional) ── */}
              {isCnx && (
                <div>
                  <SectionHeader>Concentrix</SectionHeader>
                  <SectionCard>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                      <InlineEdit
                        type="text"
                        label="CNX Requisition ID"
                        fieldName="cnx_requisition_id"
                        value={jr.cnx_requisition_id}
                        onSave={handleFieldSave}
                      />
                      <InlineEdit
                        type="text"
                        label="Comp Grade"
                        fieldName="cnx_comp_grade"
                        value={jr.cnx_comp_grade}
                        onSave={handleFieldSave}
                      />
                      <InlineEdit
                        type="text"
                        label="Job Function"
                        fieldName="cnx_job_function"
                        value={jr.cnx_job_function}
                        onSave={handleFieldSave}
                      />
                      <InlineEdit
                        type="text"
                        label="Process"
                        fieldName="cnx_process"
                        value={jr.cnx_process}
                        onSave={handleFieldSave}
                      />
                      <InlineEdit
                        type="text"
                        label="Vertical"
                        fieldName="cnx_vertical"
                        value={jr.cnx_vertical}
                        onSave={handleFieldSave}
                      />
                      <InlineEdit
                        type="text"
                        label="Entity"
                        fieldName="cnx_entity"
                        value={jr.cnx_entity}
                        onSave={handleFieldSave}
                      />
                      <InlineEdit
                        type="url"
                        label="Workday Link"
                        fieldName="cnx_workday_link"
                        value={jr.cnx_workday_link}
                        onSave={handleFieldSave}
                      />
                      <InlineEdit
                        type="url"
                        label="AMCAT Link"
                        fieldName="cnx_amcat_link"
                        value={jr.cnx_amcat_link}
                        onSave={handleFieldSave}
                      />
                    </div>
                  </SectionCard>
                </div>
              )}

              {/* ── Full-width text sections at bottom ── */}
              <div>
                <SectionHeader>Job Description</SectionHeader>
                <SectionCard>
                  <InlineEdit
                    type="textarea"
                    label="JD Details"
                    fieldName="jd_details"
                    value={jr.jd_details}
                    onSave={handleFieldSave}
                  />
                </SectionCard>
              </div>

              <div>
                <SectionHeader>Search Strategy</SectionHeader>
                <SectionCard>
                  <InlineEdit
                    type="textarea"
                    label="Search Strategy"
                    fieldName="search_strategy"
                    value={jr.search_strategy}
                    onSave={handleFieldSave}
                  />
                </SectionCard>
              </div>

              <div>
                <SectionHeader>Internal Notes</SectionHeader>
                <SectionCard>
                  <InlineEdit
                    type="textarea"
                    label="JR Journal"
                    fieldName="jr_journal"
                    value={jr.jr_journal}
                    onSave={handleFieldSave}
                  />
                </SectionCard>
              </div>

              {/* Activity Timeline */}
              <ActivityTimeline
                activities={activities}
                entityType="job_requisition"
              />

              {/* ── Metadata (read-only) ── */}
              <div className="flex gap-6 text-xs text-muted-foreground pt-2">
                <span>
                  Created: {jr.created_at ? new Date(jr.created_at).toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" }) : "Unknown"}
                </span>
                <span>
                  Updated: {jr.updated_at ? new Date(jr.updated_at).toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" }) : "Unknown"}
                </span>
              </div>
            </TabsContent>

            {/* ── Candidates Tab (unchanged) ── */}
            <TabsContent value="candidates" className="mt-6">
              {taggedCandidates.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[200px]">Name</TableHead>
                      <TableHead className="w-[160px]">Skills</TableHead>
                      <TableHead className="w-[120px]">Location</TableHead>
                      <TableHead className="w-[80px] text-right">Exp</TableHead>
                      <TableHead className="w-[100px]">Stage</TableHead>
                      <TableHead className="w-[100px]">Source</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {taggedCandidates.map((c) => {
                      const stage = getStageForStatus(c.general_status);
                      const name =
                        c.full_name || c.first_name || c.email || "Unknown";
                      const skills = c.tech_stack
                        ? c.tech_stack
                            .split(",")
                            .map((s: string) => s.trim())
                            .filter(Boolean)
                            .slice(0, 3)
                        : [];

                      return (
                        <TableRow key={c.id} data-row className="group">
                          <TableCell>
                            <Link
                              href={`/candidates/${c.id}`}
                              className="font-medium text-foreground group-hover:text-primary transition-colors"
                            >
                              {name}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {c.email}
                            </p>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {skills.map((s: string) => (
                                <span
                                  key={s}
                                  className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium bg-secondary text-secondary-foreground"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {c.city_of_residence || "\u2014"}
                          </TableCell>
                          <TableCell className="text-right text-sm text-muted-foreground">
                            {c.years_experience ? `${c.years_experience}y` : "\u2014"}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`text-[10px] ${STAGE_COLORS[stage]}`}
                            >
                              {getStageName(stage)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {c.source_name || "\u2014"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <Users className="mb-3 h-8 w-8" />
                  <p className="text-sm">No candidates tagged to this JR</p>
                  <p className="text-xs mt-1">
                    Tag candidates from the candidates page
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
