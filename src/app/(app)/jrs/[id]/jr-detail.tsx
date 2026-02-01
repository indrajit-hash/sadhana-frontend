"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  MapPin,
  Clock,
  Users,
  Target,
  Calendar,
  Briefcase,
  FileText,
  ExternalLink,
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
import { getStageForStatus, getStageName } from "@/lib/types";
import type { PipelineStage } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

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

function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number | null | undefined;
}) {
  if (!value && value !== 0) return null;
  return (
    <div className="flex items-start gap-2.5 py-1.5">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <div>
        <p className="text-[11px] text-muted-foreground">{label}</p>
        <p className="text-sm">{value}</p>
      </div>
    </div>
  );
}

export function JRDetail({
  jr,
  taggedCandidates,
}: {
  jr: any;
  taggedCandidates: any[];
}) {
  const mandatoryTechs = jr.mandatory_technologies
    ? jr.mandatory_technologies
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean)
    : [];
  const optionalTechs = jr.optional_technologies
    ? jr.optional_technologies
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean)
    : [];

  const [publishedOnWebsite, setPublishedOnWebsite] = useState(jr.published_on_website ?? false);
  const [publishLoading, setPublishLoading] = useState(false);

  const handlePublishToggle = async () => {
    setPublishLoading(true);
    const newValue = !publishedOnWebsite;
    const { error } = await supabase
      .from("job_requisitions")
      .update({ published_on_website: newValue })
      .eq("id", jr.id);
    if (error) {
      toast.error("Failed to update publish status");
    } else {
      setPublishedOnWebsite(newValue);
      toast.success(newValue ? "Published to airful.work" : "Removed from airful.work");
    }
    setPublishLoading(false);
  };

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
            <h1 className="text-sm font-semibold truncate">
              {jr.position_name_text || "Open Position"}
            </h1>
          </div>
        </div>
        {jr.priority && jr.priority <= 2 && (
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

            <TabsContent value="details" className="mt-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* Left — Requirements */}
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
                      Requirements
                    </h3>
                    <div className="rounded-lg border border-border bg-card p-4 space-y-0.5">
                      <InfoItem
                        icon={Clock}
                        label="Min Experience"
                        value={
                          jr.min_years_exp
                            ? `${jr.min_years_exp}+ years`
                            : null
                        }
                      />
                      <InfoItem
                        icon={Briefcase}
                        label="Compensation"
                        value={jr.comp_range}
                      />
                      <InfoItem
                        icon={Users}
                        label="Open Positions"
                        value={jr.num_open_positions}
                      />
                      <InfoItem
                        icon={MapPin}
                        label="Preferred Cities"
                        value={jr.preferred_cities}
                      />
                      <InfoItem
                        icon={MapPin}
                        label="Preferred Countries"
                        value={jr.preferred_countries}
                      />
                      <InfoItem
                        icon={Briefcase}
                        label="Engagement Type"
                        value={jr.engagement_type}
                      />
                      <InfoItem
                        icon={Briefcase}
                        label="Industry"
                        value={jr.hiring_industry_type}
                      />
                      <InfoItem
                        icon={Calendar}
                        label="Target Closure"
                        value={jr.target_closure_date}
                      />
                    </div>
                  </div>

                  {/* Posting status */}
                  <div>
                    <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
                      Posting Status
                    </h3>
                    <div className="rounded-lg border border-border bg-card p-4 space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Naukri</span>
                        <span>{jr.naukri_post_status || "Not posted"}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">LinkedIn</span>
                        <span>
                          {jr.linkedin_post_status || "Not posted"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          Share with Partners
                        </span>
                        <span>{jr.share_with_partners ? "Yes" : "No"}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          Published on Website
                        </span>
                        <button
                          onClick={handlePublishToggle}
                          disabled={publishLoading}
                          className={cn(
                            "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                            publishedOnWebsite ? "bg-primary" : "bg-secondary"
                          )}
                        >
                          <span
                            className={cn(
                              "inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform",
                              publishedOnWebsite
                                ? "translate-x-[18px]"
                                : "translate-x-[3px]"
                            )}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right — Technologies + JD */}
                <div className="space-y-6">
                  {mandatoryTechs.length > 0 && (
                    <div>
                      <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
                        Mandatory Technologies
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {mandatoryTechs.map((t: string) => (
                          <Badge key={t} variant="secondary" className="text-xs">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {optionalTechs.length > 0 && (
                    <div>
                      <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
                        Optional Technologies
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {optionalTechs.map((t: string) => (
                          <Badge
                            key={t}
                            variant="outline"
                            className="text-xs"
                          >
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {jr.jd_details && (
                    <div>
                      <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
                        Job Description
                      </h3>
                      <div className="rounded-lg border border-border bg-card p-4">
                        <p className="text-sm text-foreground/80 whitespace-pre-wrap">
                          {jr.jd_details}
                        </p>
                      </div>
                    </div>
                  )}

                  {jr.search_strategy && (
                    <div>
                      <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
                        Search Strategy
                      </h3>
                      <div className="rounded-lg border border-border bg-card p-4">
                        <p className="text-sm text-foreground/80 whitespace-pre-wrap">
                          {jr.search_strategy}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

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
