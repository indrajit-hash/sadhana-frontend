"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {

  Mail,
  Phone,
  MapPin,
  ExternalLink,
  FileText,
  Download,
  Plus,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronUp,
  Upload,
  Loader2,
  Sparkles,
  Send,
  ImagePlus,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InlineEdit } from "@/components/ui/inline-edit";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getStageForStatus, INTERVIEW_TYPE_LABELS, INTERVIEW_TYPE_COLORS, PIPELINE_STAGES } from "@/lib/types";
import type { Candidate, CandidateLookupData, PipelineStage, Interview, InterviewType, Comment } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { ActivityTimeline, type ActivityLogEntry } from "@/components/activity-timeline";
import { CommentsSection } from "@/components/comments-section";
import { OutreachModal } from "@/components/outreach-modal";
import type { EmailTemplate, CandidateCommunication } from "@/lib/outreach-types";
import { OUTREACH_STATUS_COLORS, OUTREACH_STATUS_OPTIONS } from "@/lib/outreach-types";
import type { AIMatchResult } from "@/lib/ai-match-types";
import { scoreColor } from "@/lib/ai-match-types";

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

// Flat list of all status options for the dropdown
const STATUS_OPTIONS = Object.values(PIPELINE_STAGES).flat().map((status) => ({
  value: status,
  label: status,
}));

// CNX-specific sourcing status options
const CNX_SOURCING_STATUS_OPTIONS = [
  { value: "New", label: "New" },
  { value: "Passed pre screen", label: "Passed pre screen" },
  { value: "Failed pre screen", label: "Failed pre screen" },
  { value: "sent workday link", label: "Sent workday link" },
  { value: "Call Back", label: "Call Back" },
  { value: "No response", label: "No response" },
  { value: "Hr select", label: "HR Select" },
  { value: "Hr reject", label: "HR Reject" },
  { value: "Ops select", label: "Ops Select" },
  { value: "Ops reject", label: "Ops Reject" },
  { value: "passed client final interview", label: "Passed client final interview" },
  { value: "Failed client final interview", label: "Failed client final interview" },
  { value: "Versant reject", label: "Versant Reject" },
  { value: "Duplicate", label: "Duplicate" },
  { value: "On hold", label: "On Hold" },
  { value: "Sent to Client", label: "Sent to Client" },
];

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

// ─── Screenshot Upload ───
function ScreenshotUpload({
  label,
  fieldName,
  value,
  candidateId,
  onSaved,
}: {
  label: string;
  fieldName: string;
  value: string | null;
  candidateId: string;
  onSaved: (fieldName: string, url: string | null) => void;
}) {
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large. Maximum 5MB.");
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file (PNG, JPG, etc.).");
      return;
    }

    setUploading(true);
    try {
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath = `${candidateId}/${fieldName}/${Date.now()}-${sanitizedName}`;

      const { error: uploadError } = await supabase.storage
        .from("screenshots")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("screenshots")
        .getPublicUrl(filePath);

      await supabase
        .from("candidates")
        .update({ [fieldName]: urlData.publicUrl })
        .eq("id", candidateId);

      onSaved(fieldName, urlData.publicUrl);
      toast.success(`${label} uploaded`);
    } catch (err) {
      console.error("Screenshot upload error:", err);
      toast.error("Failed to upload screenshot");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleRemove = async () => {
    try {
      await supabase
        .from("candidates")
        .update({ [fieldName]: null })
        .eq("id", candidateId);
      onSaved(fieldName, null);
      toast.success(`${label} removed`);
    } catch {
      toast.error("Failed to remove screenshot");
    }
  };

  const imageUrl = value && (value.startsWith("http://") || value.startsWith("https://")) ? value : null;

  return (
    <div className="py-2.5 border-b border-border/50 last:border-0">
      <p className="text-xs font-medium text-muted-foreground mb-1.5">{label}</p>
      {imageUrl ? (
        <div className="flex items-start gap-2">
          <a href={imageUrl} target="_blank" rel="noopener noreferrer" className="block group">
            <img
              src={imageUrl}
              alt={label}
              className="h-20 max-w-[160px] rounded border border-border object-cover transition-opacity group-hover:opacity-80"
            />
          </a>
          <button
            onClick={handleRemove}
            className="mt-0.5 rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
            title="Remove"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary">
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ImagePlus className="h-3.5 w-3.5" />
          )}
          {uploading ? "Uploading…" : "Upload screenshot"}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleUpload}
            disabled={uploading}
          />
        </label>
      )}
    </div>
  );
}

function isValidUrl(s: string | null | undefined): boolean {
  if (!s) return false;
  return s.startsWith("http://") || s.startsWith("https://");
}

// ─── Score Dots Component ───
function ScoreDots({ score, label }: { score: number | null; label: string }) {
  if (score === null) return <span className="text-xs text-muted-foreground">{label}: —</span>;
  return (
    <span className="text-xs text-muted-foreground">
      {label}:{" "}
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i < score ? "text-primary" : "text-muted-foreground/30"}>●</span>
      ))}
    </span>
  );
}

// ─── Empty Interview Form ───
function emptyInterview(candidateId: string, organizationId: string): Omit<Interview, "id" | "created_at" | "updated_at"> {
  return {
    organization_id: organizationId,
    candidate_id: candidateId,
    job_requisition_id: null,
    interview_type: "general_screening",
    interview_date: null,
    date_raw: null,
    interviewer_id: null,
    interviewer_name: null,
    attitude_score: null,
    comms_score: null,
    technical_score: null,
    notice_period_check: null,
    salary_range_check: null,
    job_offer_in_hand: null,
    doj_if_offer: null,
    reason_for_change: null,
    qualitative_feedback: null,
    jr_qualification_notes: null,
    recording_url: null,
  };
}

// ─── Outreach Email Card (expandable) ───
function OutreachEmailCard({ comm }: { comm: CandidateCommunication }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <SectionCard className="p-3">
      <button
        type="button"
        className="w-full text-left"
        onClick={() => setExpanded((e) => !e)}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{comm.subject}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              To: {comm.recipient_email}
              {comm.sent_at && (
                <> · {new Date(comm.sent_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge
              variant="outline"
              className={`text-[10px] ${OUTREACH_STATUS_COLORS[comm.status] || ""}`}
            >
              {comm.status}
            </Badge>
            {expanded ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
          </div>
        </div>
        {!expanded && comm.body && (
          <p className="text-xs text-muted-foreground mt-2 whitespace-pre-wrap line-clamp-2">
            {comm.body}
          </p>
        )}
      </button>
      {expanded && (
        <div className="mt-3 pt-3 border-t border-border">
          <p className="text-xs text-foreground/80 whitespace-pre-wrap leading-relaxed">
            {comm.body}
          </p>
        </div>
      )}
    </SectionCard>
  );
}

export function CandidateDetail({
  candidate: initialCandidate,
  technologies,
  interviews: initialInterviews,
  activities: initialActivities,
  lookups,
  communications: initialCommunications = [],
  templates = [],
  matchResults: initialMatchResults = [],
  availableJRs = [],
  comments: initialComments = [],
}: {
  candidate: Candidate;
  technologies: Tech[];
  interviews: Interview[];
  activities: ActivityLogEntry[];
  lookups: CandidateLookupData;
  communications?: CandidateCommunication[];
  templates?: EmailTemplate[];
  matchResults?: AIMatchResult[];
  availableJRs?: { id: string; jr_number: string | null; position_name: string | null }[];
  comments?: Comment[];
}) {
  const [c, setC] = useState<Candidate>(initialCandidate);
  const [interviews, setInterviews] = useState<Interview[]>(initialInterviews);
  const [activities, setActivities] = useState<ActivityLogEntry[]>(initialActivities);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingInterview, setEditingInterview] = useState<Interview | null>(null);
  const [formData, setFormData] = useState<Omit<Interview, "id" | "created_at" | "updated_at">>(
    emptyInterview("", "")
  );
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [resumeUploading, setResumeUploading] = useState(false);
  const [extractionStatus, setExtractionStatus] = useState<"idle" | "uploading" | "extracting" | "parsing" | "done" | "error">("idle");
  const [outreachOpen, setOutreachOpen] = useState(false);
  const [outreachSuggestedCategory, setOutreachSuggestedCategory] = useState<string | undefined>();
  const [communications, setCommunications] = useState<CandidateCommunication[]>(initialCommunications);
  const [matchResults, setMatchResults] = useState<AIMatchResult[]>(initialMatchResults);
  const [selectedJRId, setSelectedJRId] = useState<string>("");
  const [scoring, setScoring] = useState(false);
  const auth = useAuth();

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

  // Sync CNX fields from the tagged JR — used both on field change and on mount
  const syncCnxFieldsFromJR = useCallback(async (jrNumber: string) => {
    const { data: jr } = await supabase
      .from("job_requisitions")
      .select("cnx_comp_grade, cnx_requisition_id, cnx_job_function, cnx_workday_link, cnx_process, cnx_recruiter_id")
      .ilike("jr_number", jrNumber.trim())
      .single();

    if (!jr) return;

    const cnxUpdates: Record<string, string | null> = {};
    if (jr.cnx_comp_grade) cnxUpdates.cnx_comp_grade = jr.cnx_comp_grade;
    if (jr.cnx_requisition_id) cnxUpdates.cnx_requisition_id = jr.cnx_requisition_id;
    if (jr.cnx_job_function) cnxUpdates.cnx_job_function = jr.cnx_job_function;
    if (jr.cnx_workday_link) cnxUpdates.cnx_workday_link = jr.cnx_workday_link;
    if (jr.cnx_process) cnxUpdates.cnx_pseudo_client = jr.cnx_process;

    if (jr.cnx_recruiter_id) {
      const { data: recruiter } = await supabase
        .from("cnx_recruiters")
        .select("name")
        .eq("id", jr.cnx_recruiter_id)
        .single();
      if (recruiter?.name) cnxUpdates.cnx_recruiter = recruiter.name;
    }

    if (Object.keys(cnxUpdates).length > 0) {
      await supabase.from("candidates").update(cnxUpdates).eq("id", c.id);
      setC((cur) => ({ ...cur, ...cnxUpdates }));
    }
  }, [c.id]);

  // Auto-populate CNX fields on mount if tagged to a CNX JR but fields are empty
  useEffect(() => {
    if (isCnx && c.suitable_for_jr && (!c.cnx_comp_grade || !c.cnx_workday_link)) {
      syncCnxFieldsFromJR(c.suitable_for_jr);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

    // Auto-set closure_date when status moves to closed/offer (if not already set)
    if (fieldName === "general_status" && typeof value === "string") {
      const closedStatuses = new Set<string>([
        ...PIPELINE_STAGES.closed,
        ...PIPELINE_STAGES.offer,
      ]);
      if (closedStatuses.has(value) && !c.closure_date) {
        const today = new Date().toISOString().slice(0, 10);
        await supabase
          .from("candidates")
          .update({ closure_date: today })
          .eq("id", c.id);
        setC((cur) => ({ ...cur, closure_date: today }));
      }
    }

    // Auto-populate CNX fields when tagged to a CNX JR
    if (fieldName === "suitable_for_jr" && typeof value === "string" && value.toUpperCase().includes("CNX")) {
      await syncCnxFieldsFromJR(value);
    }

    return true;
  };

  // ─── Resume Upload ───
  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxSize = 4 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error("File too large. Maximum size is 4MB.");
      return;
    }

    if (!file.name.match(/\.(pdf|docx|doc)$/i)) {
      toast.error("Please upload a PDF or DOCX file.");
      return;
    }

    setResumeUploading(true);
    setExtractionStatus("uploading");

    try {
      // Step 1: Upload to Supabase Storage
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath = `${c.id}/${Date.now()}-${sanitizedName}`;

      const { error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("resumes")
        .getPublicUrl(filePath);

      // Update candidate with resume URL
      await supabase
        .from("candidates")
        .update({ resume_url: urlData.publicUrl })
        .eq("id", c.id);

      setC((cur) => ({ ...cur, resume_url: urlData.publicUrl }));
      setExtractionStatus("extracting");

      // Step 2: Extract text from resume
      const extractFormData = new FormData();
      extractFormData.append("file", file);

      const extractRes = await fetch("/api/resume/extract", {
        method: "POST",
        body: extractFormData,
      });

      if (extractRes.ok) {
        const { text } = await extractRes.json();
        if (text) {
          // Save extracted text
          await supabase
            .from("candidates")
            .update({ resume_text: text })
            .eq("id", c.id);

          setC((cur) => ({ ...cur, resume_text: text }));
          setExtractionStatus("parsing");

          // Step 3: Parse structured fields (optional enhancement)
          try {
            const parseRes = await fetch("/api/resume/parse", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text }),
            });

            if (parseRes.ok) {
              const parsed = await parseRes.json();
              // Only update fields that are currently empty
              const updates: Record<string, string | number | null> = {};
              if (!c.email && parsed.email) updates.email = parsed.email;
              if (!c.phone && parsed.phone) updates.phone = parsed.phone;
              if (!c.city_of_residence && parsed.city_of_residence) updates.city_of_residence = parsed.city_of_residence;
              if (!c.country_of_residence && parsed.country_of_residence) updates.country_of_residence = parsed.country_of_residence;
              if (!c.years_experience && parsed.years_experience) updates.years_experience = parsed.years_experience;
              if (!c.tech_stack && parsed.tech_stack) updates.tech_stack = parsed.tech_stack;
              if (!c.linkedin_url && parsed.linkedin_url) updates.linkedin_url = parsed.linkedin_url;
              if (!c.highest_qualification && parsed.highest_qualification) updates.highest_qualification = parsed.highest_qualification;

              if (Object.keys(updates).length > 0) {
                await supabase
                  .from("candidates")
                  .update(updates)
                  .eq("id", c.id);
                setC((cur) => ({ ...cur, ...updates }));
              }
            }
          } catch {
            // Parsing is optional, continue silently
          }

          toast.success("Resume uploaded and processed!");
        } else {
          toast.success("Resume uploaded. Text extraction failed - the file may be scanned/image-based.");
        }
      } else {
        toast.success("Resume uploaded. Text extraction failed.");
      }

      setExtractionStatus("done");
    } catch (err: unknown) {
      console.error("Resume upload error:", err);
      toast.error("Failed to upload resume");
      setExtractionStatus("error");
    } finally {
      setResumeUploading(false);
      // Reset file input
      e.target.value = "";
    }
  };

  // ─── Interview CRUD ───
  const openAddDialog = () => {
    setEditingInterview(null);
    setFormData(emptyInterview(c.id, c.organization_id));
    setDialogOpen(true);
  };

  const openEditDialog = (iv: Interview) => {
    setEditingInterview(iv);
    const { id, created_at, updated_at, ...rest } = iv;
    setFormData(rest);
    setDialogOpen(true);
  };

  const handleSaveInterview = async () => {
    setSaving(true);
    if (editingInterview) {
      const { error, data } = await supabase
        .from("interviews")
        .update(formData)
        .eq("id", editingInterview.id)
        .select()
        .single();
      if (error) {
        toast.error("Failed to update interview");
        setSaving(false);
        return;
      }
      setInterviews((prev) => prev.map((iv) => (iv.id === editingInterview.id ? data : iv)));
      toast.success("Interview updated");
      // Log activity and update local state
      const { data: activityData } = await supabase.from("activity_log").insert({
        organization_id: c.organization_id,
        entity_type: "candidate",
        entity_id: c.id,
        event_type: "interview_updated",
        new_value: `${INTERVIEW_TYPE_LABELS[formData.interview_type as InterviewType] || formData.interview_type}${formData.interview_date ? ` - ${formData.interview_date}` : ""}`,
        actor_id: auth.id ?? null,
      }).select("*, actor:profiles!actor_id(full_name:display_name)").single();
      if (activityData) {
        setActivities((prev) => [activityData as ActivityLogEntry, ...prev]);
      }
    } else {
      const { error, data } = await supabase
        .from("interviews")
        .insert(formData)
        .select()
        .single();
      if (error) {
        toast.error("Failed to create interview");
        setSaving(false);
        return;
      }
      setInterviews((prev) => [data, ...prev]);
      toast.success("Interview added");
      // Log activity and update local state
      const { data: activityData } = await supabase.from("activity_log").insert({
        organization_id: c.organization_id,
        entity_type: "candidate",
        entity_id: c.id,
        event_type: "interview_added",
        new_value: `${INTERVIEW_TYPE_LABELS[formData.interview_type as InterviewType] || formData.interview_type}${formData.interview_date ? ` - ${formData.interview_date}` : ""}`,
        actor_id: auth.id ?? null,
      }).select("*, actor:profiles!actor_id(full_name:display_name)").single();
      if (activityData) {
        setActivities((prev) => [activityData as ActivityLogEntry, ...prev]);
      }
    }
    setSaving(false);
    setDialogOpen(false);
  };

  const handleDeleteInterview = async (id: string) => {
    const { error } = await supabase.from("interviews").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete interview");
      return;
    }
    setInterviews((prev) => prev.filter((iv) => iv.id !== id));
    setDeleteConfirmId(null);
    toast.success("Interview deleted");
  };

  const updateForm = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value || null }));
  };

  return (
    <div className="flex h-full flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-3 border-b border-border px-6 py-3">
        <div className="flex-1 min-w-0">
          <h1 className="text-base font-semibold tracking-tight truncate">{name}</h1>
        </div>
        <Badge variant="outline" className={`${STAGE_COLORS[stage]}`}>
          {c.general_status || "New"}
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
              <TabsTrigger
                value="outreach"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 pb-3"
              >
                Outreach {communications.length > 0 && <Badge variant="secondary" className="ml-1.5 h-4 text-[10px] px-1.5">{communications.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger
                value="ai-match"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 pb-3"
              >
                AI Match {matchResults.length > 0 && <Badge variant="secondary" className="ml-1.5 h-4 text-[10px] px-1.5">{matchResults.length}</Badge>}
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
                    <InlineEdit type="select" label="General Status" fieldName="general_status" value={c.general_status} options={STATUS_OPTIONS} onSave={handleFieldSave} />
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
                    <InlineEdit type="select" label="Tagged to JR" fieldName="suitable_for_jr" value={c.suitable_for_jr} options={lookups.jobRequisitions} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="Suitable for Client" fieldName="suitable_for_client" value={c.suitable_for_client} onSave={handleFieldSave} />
                    <InlineEdit type="select" label="Sourcer" fieldName="sourcer_id" value={c.sourcer_id} options={lookups.teamMembers} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="Sourcing Credit" fieldName="sourcing_credit" value={c.sourcing_credit} onSave={handleFieldSave} />
                    <InlineEdit type="text" label="End User Client" fieldName="end_user_client" value={c.end_user_client} onSave={handleFieldSave} readOnly />
                    <InlineEdit type="text" label="Client POC" fieldName="client_poc" value={c.client_poc} onSave={handleFieldSave} readOnly />
                    <InlineEdit type="text" label="Position Name" fieldName="position_name" value={c.position_name} onSave={handleFieldSave} readOnly />
                    <InlineEdit type="text" label="JR Status" fieldName="jr_status" value={c.jr_status} onSave={handleFieldSave} readOnly />
                    <InlineEdit
                      type="select"
                      label="Outreach Status"
                      fieldName="outreach_status"
                      value={c.outreach_status}
                      options={OUTREACH_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                      onSave={async (field, value) => {
                        const ok = await handleFieldSave(field, value);
                        if (ok && (value === "email_sent" || value === "follow_up_sent")) {
                          setOutreachSuggestedCategory(value === "email_sent" ? "screening" : "follow_up");
                          setOutreachOpen(true);
                        }
                        return ok;
                      }}
                    />
                    <div className="mt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => {
                          setOutreachSuggestedCategory(undefined);
                          setOutreachOpen(true);
                        }}
                      >
                        <Send className="mr-1 h-3 w-3" />
                        Send Email
                      </Button>
                    </div>
                  </SectionCard>

                  {/* Interviews */}
                  <div className="flex items-center justify-between mb-2 mt-1">
                    <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Interviews ({interviews.length})
                    </h3>
                    <Button variant="outline" size="sm" className="h-7 text-xs" onClick={openAddDialog}>
                      <Plus className="mr-1 h-3 w-3" />
                      Add
                    </Button>
                  </div>
                  {interviews.length === 0 ? (
                    <SectionCard>
                      <p className="text-sm text-muted-foreground text-center py-3">No interviews recorded</p>
                    </SectionCard>
                  ) : (
                    <div className="space-y-2">
                      {interviews.map((iv) => {
                        const isExpanded = expandedId === iv.id;
                        const typeLbl = INTERVIEW_TYPE_LABELS[iv.interview_type as InterviewType] || iv.interview_type;
                        const typeColor = INTERVIEW_TYPE_COLORS[iv.interview_type as InterviewType] || "";
                        const dateStr = iv.interview_date
                          ? new Date(iv.interview_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                          : iv.date_raw || null;
                        const interviewer = iv.interviewer_name ||
                          (iv.interviewer_id ? lookups.teamMembers.find((t) => t.value === iv.interviewer_id)?.label : null);
                        const jrLabel = iv.job_requisition_id
                          ? lookups.jobRequisitions.find((j) => j.value === iv.job_requisition_id)?.label
                          : null;

                        return (
                          <SectionCard key={iv.id} className="p-3">
                            {/* Header row */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <Badge variant="outline" className={`text-[10px] ${typeColor}`}>{typeLbl}</Badge>
                                  {dateStr && <span className="text-xs text-muted-foreground">{dateStr}</span>}
                                  {interviewer && (
                                    <>
                                      <span className="text-xs text-muted-foreground">·</span>
                                      <span className="text-xs font-medium">{interviewer}</span>
                                    </>
                                  )}
                                </div>
                                {jrLabel && (
                                  <p className="text-[10px] text-muted-foreground mt-0.5">JR: {jrLabel}</p>
                                )}
                                {/* Scores row */}
                                <div className="flex items-center gap-3 mt-1.5">
                                  <ScoreDots score={iv.attitude_score} label="Attitude" />
                                  <ScoreDots score={iv.comms_score} label="Comms" />
                                  <ScoreDots score={iv.technical_score} label="Technical" />
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => openEditDialog(iv)}>
                                  <Pencil className="h-3 w-3" />
                                </Button>
                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-destructive/70 hover:text-destructive" onClick={() => setDeleteConfirmId(iv.id)}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setExpandedId(isExpanded ? null : iv.id)}>
                                  {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                </Button>
                              </div>
                            </div>

                            {/* Qualitative feedback preview (always visible if present) */}
                            {iv.qualitative_feedback && !isExpanded && (
                              <p className="text-xs text-muted-foreground mt-1.5 italic line-clamp-1">
                                &ldquo;{iv.qualitative_feedback}&rdquo;
                              </p>
                            )}

                            {/* Expanded details */}
                            {isExpanded && (
                              <div className="mt-3 pt-3 border-t border-border space-y-2 text-xs">
                                {iv.notice_period_check && <div><span className="text-muted-foreground">Notice Period:</span> {iv.notice_period_check}</div>}
                                {iv.salary_range_check && <div><span className="text-muted-foreground">Salary Range:</span> {iv.salary_range_check}</div>}
                                {iv.job_offer_in_hand && <div><span className="text-muted-foreground">Offer in Hand:</span> {iv.job_offer_in_hand}</div>}
                                {iv.doj_if_offer && <div><span className="text-muted-foreground">DOJ if offer:</span> {iv.doj_if_offer}</div>}
                                {iv.reason_for_change && <div><span className="text-muted-foreground">Reason for Change:</span> {iv.reason_for_change}</div>}
                                {iv.qualitative_feedback && <div><span className="text-muted-foreground">Feedback:</span> <span className="whitespace-pre-line">{iv.qualitative_feedback}</span></div>}
                                {iv.jr_qualification_notes && <div><span className="text-muted-foreground">JR Qualifications:</span> <span className="whitespace-pre-line">{iv.jr_qualification_notes}</span></div>}
                                {iv.recording_url && (
                                  <div>
                                    <span className="text-muted-foreground">Recording:</span>{" "}
                                    <a href={iv.recording_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                      {iv.recording_url}
                                    </a>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Delete confirm */}
                            {deleteConfirmId === iv.id && (
                              <div className="mt-2 pt-2 border-t border-border flex items-center gap-2">
                                <span className="text-xs text-destructive">Delete this interview?</span>
                                <Button variant="destructive" size="sm" className="h-6 text-xs" onClick={() => handleDeleteInterview(iv.id)}>
                                  Confirm
                                </Button>
                                <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setDeleteConfirmId(null)}>
                                  Cancel
                                </Button>
                              </div>
                            )}
                          </SectionCard>
                        );
                      })}
                    </div>
                  )}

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
                        <InlineEdit type="select" label="CNX Sourcing Status" fieldName="cnx_sourcing_status" value={c.cnx_sourcing_status} options={CNX_SOURCING_STATUS_OPTIONS} onSave={handleFieldSave} />
                        <ScreenshotUpload label="CNX Form Screenshots" fieldName="cnx_form_screenshots" value={c.cnx_form_screenshots} candidateId={c.id} onSaved={(f, url) => setC((cur) => ({ ...cur, [f]: url }))} />
                        <ScreenshotUpload label="CNX AMCAT Screenshot" fieldName="cnx_amcat_screenshot" value={c.cnx_amcat_screenshot} candidateId={c.id} onSaved={(f, url) => setC((cur) => ({ ...cur, [f]: url }))} />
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

              {/* Activity Timeline */}
              <ActivityTimeline
                activities={activities}
                entityType="candidate"
                className="mt-6"
              />

              {/* Comments */}
              <CommentsSection
                entityType="candidate"
                entityId={c.id}
                initialComments={initialComments}
              />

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
              {/* Upload/Replace Button */}
              <div className="flex items-center gap-3 mb-4">
                <label>
                  <input
                    type="file"
                    accept=".pdf,.docx,.doc"
                    onChange={handleResumeUpload}
                    className="hidden"
                    disabled={resumeUploading}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={resumeUploading}
                    asChild
                  >
                    <span className="cursor-pointer">
                      {resumeUploading ? (
                        <>
                          {extractionStatus === "uploading" && (
                            <>
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              Uploading...
                            </>
                          )}
                          {extractionStatus === "extracting" && (
                            <>
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              Extracting text...
                            </>
                          )}
                          {extractionStatus === "parsing" && (
                            <>
                              <Sparkles className="mr-1.5 h-3.5 w-3.5 animate-pulse" />
                              Analyzing...
                            </>
                          )}
                        </>
                      ) : (
                        <>
                          <Upload className="mr-1.5 h-3.5 w-3.5" />
                          {c.resume_url ? "Replace Resume" : "Upload Resume"}
                        </>
                      )}
                    </span>
                  </Button>
                </label>
                {isValidUrl(c.resume_url) && (
                  <Button variant="ghost" size="sm" asChild>
                    <a
                      href={c.resume_url!}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      Download
                    </a>
                  </Button>
                )}
              </div>

              {/* Resume Content */}
              {c.resume_text ? (
                <div className="rounded-lg border border-border bg-card p-4">
                  <p className="text-sm text-foreground/80 whitespace-pre-wrap leading-relaxed">
                    {c.resume_text}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
                  <FileText className="mb-3 h-8 w-8 text-muted-foreground/40" />
                  {c.resume_url ? (
                    isValidUrl(c.resume_url) ? (
                      <>
                        <p className="text-sm">Resume text not yet extracted</p>
                        <p className="text-xs mt-1 text-muted-foreground/60">
                          The file was uploaded but text extraction may still be processing
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm">Resume file not available for download</p>
                        <p className="text-xs mt-1 text-muted-foreground/60">
                          Original file: {c.resume_url}
                        </p>
                      </>
                    )
                  ) : (
                    <>
                      <p className="text-sm">No resume uploaded</p>
                      <p className="text-xs mt-1 text-muted-foreground/60">
                        Click &quot;Upload Resume&quot; above to add one
                      </p>
                    </>
                  )}
                </div>
              )}
            </TabsContent>

            {/* ─── Outreach Tab ─── */}
            <TabsContent value="outreach" className="mt-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-muted-foreground">
                  Communication history for this candidate
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setOutreachSuggestedCategory(undefined);
                    setOutreachOpen(true);
                  }}
                >
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                  Send Email
                </Button>
              </div>

              {communications.length > 0 ? (
                <div className="space-y-3">
                  {communications.map((comm) => (
                    <OutreachEmailCard key={comm.id} comm={comm} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
                  <Send className="mb-3 h-8 w-8 text-muted-foreground/40" />
                  <p className="text-sm">No emails sent yet</p>
                  <p className="text-xs mt-1 text-muted-foreground/60">
                    Send the first email using the button above or change the outreach status
                  </p>
                </div>
              )}
            </TabsContent>

            {/* ─── AI Match Tab ─── */}
            <TabsContent value="ai-match" className="mt-6">
              {/* Score against JR */}
              <div className="flex items-center gap-3 mb-6">
                <Select value={selectedJRId} onValueChange={setSelectedJRId}>
                  <SelectTrigger className="h-9 w-72">
                    <SelectValue placeholder="Select a job requisition..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableJRs.map((jr) => (
                      <SelectItem key={jr.id} value={jr.id}>
                        {jr.jr_number ? `${jr.jr_number} · ` : ""}{jr.position_name || "Untitled"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  disabled={!selectedJRId || scoring}
                  onClick={async () => {
                    setScoring(true);
                    try {
                      const res = await fetch("/api/match/score", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          candidateId: c.id,
                          jobRequisitionId: selectedJRId,
                          organizationId: c.organization_id,
                          scoredBy: auth.id,
                        }),
                      });
                      const result = await res.json();
                      if (!res.ok) throw new Error(result.error || "Scoring failed");
                      // Find the JR info for display
                      const jrInfo = availableJRs.find((j) => j.id === selectedJRId);
                      const newMatch: AIMatchResult = {
                        ...result.match,
                        jr_number: jrInfo?.jr_number || null,
                        position_name: jrInfo?.position_name || null,
                      };
                      setMatchResults((prev) => {
                        const filtered = prev.filter((m) => m.job_requisition_id !== selectedJRId);
                        return [newMatch, ...filtered].sort((a, b) => b.overall_score - a.overall_score);
                      });
                      toast.success(`Scored ${newMatch.overall_score}% match`);
                    } catch (err: unknown) {
                      toast.error(err instanceof Error ? err.message : "Scoring failed");
                    } finally {
                      setScoring(false);
                    }
                  }}
                >
                  {scoring ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Scoring...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                      Run Match
                    </>
                  )}
                </Button>
              </div>

              {!c.resume_text && !c.tech_stack && (
                <div className="mb-4 rounded-md bg-amber-500/10 border border-amber-500/20 px-3 py-2">
                  <p className="text-xs text-amber-400">
                    Upload a resume or add tech stack data for better match accuracy.
                  </p>
                </div>
              )}

              {/* Match Results */}
              {matchResults.length > 0 ? (
                <div className="space-y-3">
                  {matchResults.map((m) => (
                    <SectionCard key={m.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Link
                              href={`/jrs/${m.job_requisition_id}`}
                              className="text-sm font-medium hover:underline truncate"
                            >
                              {m.jr_number ? `${m.jr_number} · ` : ""}{m.position_name || "JR"}
                            </Link>
                          </div>
                          {/* Sub-scores */}
                          <div className="grid grid-cols-4 gap-3 mt-3">
                            {([
                              ["Tech", m.tech_score],
                              ["Experience", m.experience_score],
                              ["Location", m.location_score],
                              ["Skills", m.skills_score],
                            ] as [string, number | null][]).map(([label, score]) => (
                              <div key={label}>
                                <p className="text-[10px] text-muted-foreground mb-1">{label}</p>
                                <div className="h-1.5 w-full rounded-full bg-muted">
                                  <div
                                    className={`h-full rounded-full ${(score ?? 0) >= 80 ? "bg-green-500" : (score ?? 0) >= 60 ? "bg-amber-500" : "bg-red-500"}`}
                                    style={{ width: `${score ?? 0}%` }}
                                  />
                                </div>
                                <p className="text-[10px] text-muted-foreground mt-0.5">{score ?? 0}%</p>
                              </div>
                            ))}
                          </div>
                          {/* Reasoning */}
                          {m.reasoning && (
                            <p className="text-xs text-muted-foreground mt-3">{m.reasoning}</p>
                          )}
                          {/* Strengths & Gaps */}
                          <div className="grid grid-cols-2 gap-4 mt-3">
                            {m.strengths?.length > 0 && (
                              <div>
                                <p className="text-[10px] font-medium text-green-400 mb-1">Strengths</p>
                                <ul className="space-y-0.5">
                                  {m.strengths.map((s, i) => (
                                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                                      <span className="text-green-400 mt-0.5">+</span> {s}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {m.gaps?.length > 0 && (
                              <div>
                                <p className="text-[10px] font-medium text-red-400 mb-1">Gaps</p>
                                <ul className="space-y-0.5">
                                  {m.gaps.map((g, i) => (
                                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                                      <span className="text-red-400 mt-0.5">−</span> {g}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                          {/* Meta */}
                          <p className="text-[10px] text-muted-foreground/60 mt-2">
                            Scored {new Date(m.scored_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                            {m.model_used && <> · {m.model_used}</>}
                          </p>
                        </div>
                        {/* Overall Score + Re-score button */}
                        <div className="flex flex-col items-center gap-2 shrink-0">
                          <Badge variant="outline" className={`text-lg px-3 py-1 font-semibold ${scoreColor(m.overall_score)}`}>
                            {m.overall_score}%
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 text-[10px] px-2"
                            disabled={scoring}
                            onClick={async () => {
                              setScoring(true);
                              try {
                                const res = await fetch("/api/match/score", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    candidateId: c.id,
                                    jobRequisitionId: m.job_requisition_id,
                                    organizationId: c.organization_id,
                                    scoredBy: auth.id,
                                  }),
                                });
                                const result = await res.json();
                                if (!res.ok) throw new Error(result.error || "Scoring failed");
                                const updated: AIMatchResult = {
                                  ...result.match,
                                  jr_number: m.jr_number,
                                  position_name: m.position_name,
                                };
                                setMatchResults((prev) =>
                                  prev.map((x) => (x.job_requisition_id === m.job_requisition_id ? updated : x))
                                    .sort((a, b) => b.overall_score - a.overall_score)
                                );
                                toast.success(`Re-scored: ${updated.overall_score}%`);
                              } catch (err: unknown) {
                                toast.error(err instanceof Error ? err.message : "Re-scoring failed");
                              } finally {
                                setScoring(false);
                              }
                            }}
                          >
                            Re-score
                          </Button>
                        </div>
                      </div>
                    </SectionCard>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
                  <Sparkles className="mb-3 h-8 w-8 text-muted-foreground/40" />
                  <p className="text-sm">No AI match scores yet</p>
                  <p className="text-xs mt-1 text-muted-foreground/60">
                    Select a job requisition above and click "Run Match" to score this candidate
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* ─── Outreach Modal ─── */}
      <OutreachModal
        open={outreachOpen}
        onOpenChange={setOutreachOpen}
        candidate={{
          id: c.id,
          full_name: c.full_name,
          first_name: c.first_name,
          email: c.email,
          phone: c.phone,
          city_of_residence: c.city_of_residence,
          country_of_residence: c.country_of_residence,
          years_experience: c.years_experience,
          current_ctc_lpa: c.current_ctc_lpa,
          expected_ctc_lpa: c.expected_ctc_lpa,
          notice_period_days: c.notice_period_days,
          tech_stack: c.tech_stack,
          highest_qualification: c.highest_qualification,
          linkedin_url: c.linkedin_url,
          position_name: c.position_name,
          suitable_for_jr: c.suitable_for_jr,
          suitable_for_client: c.suitable_for_client,
          end_user_client: c.end_user_client,
          organization_id: c.organization_id,
          // CNX-specific
          cnx_workday_link: c.cnx_workday_link,
          cnx_requisition_id: c.cnx_requisition_id,
          cnx_job_function: c.cnx_job_function,
          cnx_comp_grade: c.cnx_comp_grade,
        }}
        templates={templates}
        suggestedCategory={outreachSuggestedCategory}
        onSent={(comm) => {
          setCommunications((prev) => [comm, ...prev]);
          setC((cur) => ({ ...cur, outreach_status: "email_sent" }));
        }}
      />

      {/* ─── Interview Add/Edit Dialog ─── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingInterview ? "Edit Interview" : "Add Interview"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Type + JR */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Type</label>
                <Select value={formData.interview_type} onValueChange={(v) => updateForm("interview_type", v)}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.entries(INTERVIEW_TYPE_LABELS) as [InterviewType, string][]).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">JR (optional)</label>
                <Select value={formData.job_requisition_id || "__none__"} onValueChange={(v) => updateForm("job_requisition_id", v === "__none__" ? null : v)}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">None</SelectItem>
                    {lookups.jobRequisitions.map((j) => (
                      <SelectItem key={j.value} value={j.value}>{j.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Date + Interviewer */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Date</label>
                <Input type="date" className="h-9" value={formData.interview_date || ""} onChange={(e) => updateForm("interview_date", e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Interviewer</label>
                <Select value={formData.interviewer_id || "__custom__"} onValueChange={(v) => {
                  if (v === "__custom__") {
                    updateForm("interviewer_id", null);
                  } else {
                    updateForm("interviewer_id", v);
                    updateForm("interviewer_name", lookups.teamMembers.find((t) => t.value === v)?.label || null);
                  }
                }}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__custom__">Type name below</SelectItem>
                    {lookups.teamMembers.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!formData.interviewer_id && (
                  <Input className="h-9 mt-1" placeholder="External interviewer name" value={formData.interviewer_name || ""} onChange={(e) => updateForm("interviewer_name", e.target.value)} />
                )}
              </div>
            </div>

            {/* Scores */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Scores (1–5)</label>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <span className="text-[10px] text-muted-foreground">Attitude</span>
                  <Input type="number" min={1} max={5} className="h-9" value={formData.attitude_score ?? ""} onChange={(e) => updateForm("attitude_score", e.target.value ? Number(e.target.value) : null)} />
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground">Comms</span>
                  <Input type="number" min={1} max={5} className="h-9" value={formData.comms_score ?? ""} onChange={(e) => updateForm("comms_score", e.target.value ? Number(e.target.value) : null)} />
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground">Technical</span>
                  <Input type="number" min={1} max={5} className="h-9" value={formData.technical_score ?? ""} onChange={(e) => updateForm("technical_score", e.target.value ? Number(e.target.value) : null)} />
                </div>
              </div>
            </div>

            {/* Checks */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Notice Period</label>
                <Input className="h-9" placeholder="Yes/No + notes" value={formData.notice_period_check || ""} onChange={(e) => updateForm("notice_period_check", e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Salary Range</label>
                <Input className="h-9" placeholder="Yes/No" value={formData.salary_range_check || ""} onChange={(e) => updateForm("salary_range_check", e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Offer in Hand</label>
                <Input className="h-9" placeholder="Yes/No" value={formData.job_offer_in_hand || ""} onChange={(e) => updateForm("job_offer_in_hand", e.target.value)} />
              </div>
            </div>

            {/* DOJ + Reason */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">DOJ (if offer)</label>
                <Input className="h-9" value={formData.doj_if_offer || ""} onChange={(e) => updateForm("doj_if_offer", e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Reason for Change</label>
                <Input className="h-9" value={formData.reason_for_change || ""} onChange={(e) => updateForm("reason_for_change", e.target.value)} />
              </div>
            </div>

            {/* Feedback */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Qualitative Feedback</label>
              <textarea
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[60px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={formData.qualitative_feedback || ""}
                onChange={(e) => updateForm("qualitative_feedback", e.target.value)}
              />
            </div>

            {/* JR Qualification Notes */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">JR Qualification Notes</label>
              <textarea
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[60px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={formData.jr_qualification_notes || ""}
                onChange={(e) => updateForm("jr_qualification_notes", e.target.value)}
              />
            </div>

            {/* Recording URL */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Recording URL</label>
              <Input className="h-9" type="url" placeholder="https://..." value={formData.recording_url || ""} onChange={(e) => updateForm("recording_url", e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveInterview} disabled={saving}>
              {saving ? "Saving..." : editingInterview ? "Update" : "Add Interview"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
