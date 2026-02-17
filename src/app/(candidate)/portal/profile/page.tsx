"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Loader2,
  Upload,
  FileText,
  X,
  Sparkles,
  Save,
  ExternalLink,
} from "lucide-react";
import type { ParsedResume } from "@/lib/resume-parse-types";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

const supabase = createClient();

const PROFILE_SELECT =
  "id, full_name, email, phone, dob, city_of_residence, country_of_residence, ready_to_relocate, preferred_cities, years_experience, highest_qualification, current_ctc_lpa, expected_ctc_lpa, notice_period_days, tech_stack, previous_work_exp, languages_known, about_self, motivation_to_change, linkedin_url, github_id, work_samples_url, resume_url";

interface ProfileForm {
  full_name: string;
  email: string;
  phone: string;
  dob: string;
  city_of_residence: string;
  country_of_residence: string;
  ready_to_relocate: boolean;
  preferred_cities: string;
  years_experience: string;
  highest_qualification: string;
  current_ctc_lpa: string;
  expected_ctc_lpa: string;
  notice_period_days: string;
  tech_stack: string;
  previous_work_exp: string;
  languages_known: string;
  about_self: string;
  motivation_to_change: string;
  linkedin_url: string;
  github_id: string;
  work_samples_url: string;
  resume_url: string;
}

const EMPTY_FORM: ProfileForm = {
  full_name: "",
  email: "",
  phone: "",
  dob: "",
  city_of_residence: "",
  country_of_residence: "",
  ready_to_relocate: false,
  preferred_cities: "",
  years_experience: "",
  highest_qualification: "",
  current_ctc_lpa: "",
  expected_ctc_lpa: "",
  notice_period_days: "",
  tech_stack: "",
  previous_work_exp: "",
  languages_known: "",
  about_self: "",
  motivation_to_change: "",
  linkedin_url: "",
  github_id: "",
  work_samples_url: "",
  resume_url: "",
};

export default function ProfilePage() {
  const auth = useAuth();
  const [candidateId, setCandidateId] = useState<string | null>(null);
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [pageLoading, setPageLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Resume upload state
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [extractionStatus, setExtractionStatus] = useState<
    "idle" | "extracting" | "parsing" | "done" | "error"
  >("idle");
  const [extractionError, setExtractionError] = useState("");

  const set = useCallback(
    (field: keyof ProfileForm, value: string | boolean) =>
      setForm((prev) => ({ ...prev, [field]: value })),
    []
  );

  // Load candidate data on mount
  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from("candidates")
        .select(PROFILE_SELECT)
        .eq("user_id", auth.id)
        .single();

      if (error && error.code !== "PGRST116") {
        // PGRST116 = no rows returned — that's OK for new candidates
        toast.error("Failed to load profile");
      }

      if (data) {
        setCandidateId(data.id);
        setForm({
          full_name: data.full_name ?? "",
          email: data.email ?? auth.email,
          phone: data.phone ?? "",
          dob: data.dob ?? "",
          city_of_residence: data.city_of_residence ?? "",
          country_of_residence: data.country_of_residence ?? "",
          ready_to_relocate: data.ready_to_relocate ?? false,
          preferred_cities: data.preferred_cities ?? "",
          years_experience: data.years_experience?.toString() ?? "",
          highest_qualification: data.highest_qualification ?? "",
          current_ctc_lpa: data.current_ctc_lpa?.toString() ?? "",
          expected_ctc_lpa: data.expected_ctc_lpa?.toString() ?? "",
          notice_period_days: data.notice_period_days?.toString() ?? "",
          tech_stack: data.tech_stack ?? "",
          previous_work_exp: data.previous_work_exp ?? "",
          languages_known: data.languages_known ?? "",
          about_self: data.about_self ?? "",
          motivation_to_change: data.motivation_to_change ?? "",
          linkedin_url: data.linkedin_url ?? "",
          github_id: data.github_id ?? "",
          work_samples_url: data.work_samples_url ?? "",
          resume_url: data.resume_url ?? "",
        });
      } else {
        // No record yet — pre-fill email from auth
        setForm((prev) => ({ ...prev, email: auth.email }));
      }

      setPageLoading(false);
    }

    load();
  }, [auth.id, auth.email]);

  // Build save payload
  const buildPayload = useCallback(() => {
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const payload: any = {
      full_name: form.full_name.trim() || null,
      phone: form.phone.trim() || null,
      dob: form.dob || null,
      city_of_residence: form.city_of_residence.trim() || null,
      country_of_residence: form.country_of_residence.trim() || null,
      ready_to_relocate: form.ready_to_relocate,
      preferred_cities: form.preferred_cities.trim() || null,
      years_experience: form.years_experience
        ? parseFloat(form.years_experience)
        : null,
      highest_qualification: form.highest_qualification.trim() || null,
      current_ctc_lpa: form.current_ctc_lpa
        ? parseFloat(form.current_ctc_lpa)
        : null,
      expected_ctc_lpa: form.expected_ctc_lpa
        ? parseFloat(form.expected_ctc_lpa)
        : null,
      notice_period_days: form.notice_period_days
        ? parseInt(form.notice_period_days)
        : null,
      tech_stack: form.tech_stack.trim() || null,
      previous_work_exp: form.previous_work_exp.trim() || null,
      languages_known: form.languages_known.trim() || null,
      about_self: form.about_self.trim() || null,
      motivation_to_change: form.motivation_to_change.trim() || null,
      linkedin_url: form.linkedin_url.trim() || null,
      github_id: form.github_id.trim() || null,
      work_samples_url: form.work_samples_url.trim() || null,
      resume_url: form.resume_url.trim() || null,
    };
    /* eslint-enable @typescript-eslint/no-explicit-any */
    return payload;
  }, [form]);

  const handleSave = async () => {
    if (!form.full_name.trim()) {
      toast.error("Full name is required");
      return;
    }

    setSaving(true);

    const payload = buildPayload();

    if (candidateId) {
      // Update existing record
      const { error } = await supabase
        .from("candidates")
        .update(payload)
        .eq("id", candidateId);

      if (error) {
        toast.error(`Save failed: ${error.message}`);
      } else {
        toast.success("Profile saved");
      }
    } else {
      // Insert new record
      const { data, error } = await supabase
        .from("candidates")
        .insert({
          ...payload,
          email: auth.email,
          user_id: auth.id,
          organization_id: auth.organizationId,
          source_name: "Career Portal",
        })
        .select("id")
        .single();

      if (error) {
        toast.error(`Save failed: ${error.message}`);
      } else {
        setCandidateId(data.id);
        toast.success("Profile created");
      }
    }

    setSaving(false);
  };

  // Resume handlers
  const handleResumeSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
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

    setResumeFile(file);
    setExtractionStatus("extracting");
    setExtractionError("");
    setResumeText("");

    // Step 1: Extract text from resume
    const extractFormData = new FormData();
    extractFormData.append("file", file);

    try {
      const extractRes = await fetch("/api/resume/extract", {
        method: "POST",
        body: extractFormData,
      });

      if (!extractRes.ok) {
        const errorData = await extractRes.json().catch(() => ({}));
        throw new Error(
          errorData.error || "Failed to extract text from resume"
        );
      }

      const { text } = await extractRes.json();
      if (!text) {
        setExtractionStatus("done");
        toast.info(
          "Could not extract text from resume. You can still upload it."
        );
        await uploadResumeFile(file, "");
        return;
      }

      setResumeText(text);
      setExtractionStatus("parsing");

      // Step 2: Parse structured fields from text
      try {
        const parseRes = await fetch("/api/resume/parse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });

        if (parseRes.ok) {
          const parsed: ParsedResume = await parseRes.json();

          // Auto-fill ONLY empty form fields with parsed data
          setForm((prev) => ({
            ...prev,
            full_name: prev.full_name || parsed.full_name || "",
            phone: prev.phone || parsed.phone || "",
            dob: prev.dob || parsed.dob || "",
            city_of_residence:
              prev.city_of_residence || parsed.city_of_residence || "",
            country_of_residence:
              prev.country_of_residence || parsed.country_of_residence || "",
            years_experience:
              prev.years_experience ||
              (parsed.years_experience?.toString() ?? ""),
            highest_qualification:
              prev.highest_qualification ||
              parsed.highest_qualification ||
              "",
            tech_stack: prev.tech_stack || parsed.tech_stack || "",
            languages_known:
              prev.languages_known || parsed.languages_known || "",
            linkedin_url: prev.linkedin_url || parsed.linkedin_url || "",
            github_id: prev.github_id || parsed.github_id || "",
          }));

          toast.success("Resume analyzed! Fields auto-filled where empty.");
        }
      } catch {
        // Parsing failed silently — user can still fill manually
      }

      setExtractionStatus("done");

      // Step 3: Upload file to storage
      await uploadResumeFile(file, text);
    } catch (err: unknown) {
      console.error("Resume extraction error:", err);
      setExtractionStatus("error");
      setExtractionError("Could not extract text from resume");
    }
  };

  const uploadResumeFile = async (file: File, text: string) => {
    // Need a candidateId to upload — if none exists yet, save the profile first
    let currentCandidateId = candidateId;

    if (!currentCandidateId) {
      const payload = buildPayload();
      const { data, error } = await supabase
        .from("candidates")
        .insert({
          ...payload,
          email: auth.email,
          user_id: auth.id,
          organization_id: auth.organizationId,
          source_name: "Career Portal",
        })
        .select("id")
        .single();

      if (error) {
        toast.error(
          `Could not create profile for resume upload: ${error.message}`
        );
        return;
      }

      currentCandidateId = data.id;
      setCandidateId(data.id);
    }

    try {
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath = `${currentCandidateId}/${Date.now()}-${sanitizedName}`;

      const { error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("resumes")
        .getPublicUrl(filePath);

      const publicUrl = urlData.publicUrl;

      // Update form state
      setForm((prev) => ({ ...prev, resume_url: publicUrl }));

      // Update DB with resume_url and resume_text
      const updatePayload: Record<string, string | null> = {
        resume_url: publicUrl,
      };
      if (text) {
        updatePayload.resume_text = text;
      }

      await supabase
        .from("candidates")
        .update(updatePayload)
        .eq("id", currentCandidateId);

      toast.success("Resume uploaded successfully");
    } catch (err: unknown) {
      console.error("Resume upload error:", err);
      toast.error("Resume upload failed. You can try again.");
    }
  };

  const clearResume = () => {
    setResumeFile(null);
    setResumeText("");
    setExtractionStatus("idle");
    setExtractionError("");
  };

  // Loading state
  if (pageLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const saveButton = (
    <Button onClick={handleSave} disabled={saving}>
      {saving ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Save className="h-4 w-4" />
      )}
      Save
    </Button>
  );

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-foreground">My Profile</h1>
        {saveButton}
      </div>

      {/* Resume Section */}
      <section id="resume" className="rounded-lg border border-border bg-card p-5">
        <h2 className="text-sm font-medium text-foreground mb-3">Resume</h2>

        {/* Current resume link */}
        {form.resume_url && !resumeFile && (
          <div className="mb-3 flex items-center gap-2 text-sm">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <a
              href={form.resume_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline flex items-center gap-1"
            >
              View current resume
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        <div className="rounded-lg border border-dashed border-border p-5">
          {!resumeFile ? (
            <div className="flex flex-col items-center text-center">
              <Upload className="h-7 w-7 text-muted-foreground/40 mb-2" />
              <p className="text-sm text-muted-foreground mb-1">
                Upload a PDF or DOCX resume
              </p>
              <p className="text-xs text-muted-foreground/70 mb-3">
                AI will parse and auto-fill empty fields
              </p>
              <label>
                <input
                  type="file"
                  accept=".pdf,.docx,.doc"
                  onChange={handleResumeSelect}
                  className="hidden"
                />
                <Button type="button" variant="outline" size="sm" asChild>
                  <span>Choose File</span>
                </Button>
              </label>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-sm font-medium truncate">
                  {resumeFile.name}
                </span>
                <span className="text-xs text-muted-foreground shrink-0">
                  ({(resumeFile.size / 1024).toFixed(0)} KB)
                </span>
                {extractionStatus === "extracting" && (
                  <span className="text-xs text-blue-400 shrink-0 flex items-center gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Extracting...
                  </span>
                )}
                {extractionStatus === "parsing" && (
                  <span className="text-xs text-purple-400 shrink-0 flex items-center gap-1">
                    <Sparkles className="h-3 w-3 animate-pulse" />
                    AI Parsing...
                  </span>
                )}
                {extractionStatus === "done" && (
                  <span className="text-xs text-green-400 shrink-0">Done</span>
                )}
                {extractionStatus === "error" && (
                  <span className="text-xs text-red-400 shrink-0">
                    {extractionError || "Extraction failed"}
                  </span>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="ml-auto h-6 w-6 p-0 shrink-0"
                  onClick={clearResume}
                  disabled={
                    extractionStatus === "extracting" ||
                    extractionStatus === "parsing"
                  }
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
              {resumeText && (
                <div className="rounded-md bg-secondary/30 p-3 max-h-40 overflow-auto">
                  <p className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
                    {resumeText.slice(0, 1500)}
                    {resumeText.length > 1500 && "..."}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Personal Section */}
      <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="text-sm font-medium text-foreground mb-3">Personal</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field
            label="Full Name"
            value={form.full_name}
            onChange={(v) => set("full_name", v)}
            placeholder="John Doe"
          />
          <Field
            label="Email"
            value={form.email}
            onChange={() => {}}
            placeholder="you@example.com"
            disabled
          />
          <Field
            label="Phone"
            value={form.phone}
            onChange={(v) => set("phone", v)}
            placeholder="+91 98765 43210"
          />
          <Field
            label="Date of Birth"
            value={form.dob}
            onChange={(v) => set("dob", v)}
            type="date"
          />
          <Field
            label="City"
            value={form.city_of_residence}
            onChange={(v) => set("city_of_residence", v)}
            placeholder="Bangalore"
          />
          <Field
            label="Country"
            value={form.country_of_residence}
            onChange={(v) => set("country_of_residence", v)}
            placeholder="India"
          />
          <Field
            label="Preferred Cities"
            value={form.preferred_cities}
            onChange={(v) => set("preferred_cities", v)}
            placeholder="Bangalore, Mumbai, Remote"
          />
          <div className="flex items-center gap-2 self-end pb-1">
            <input
              type="checkbox"
              id="ready_to_relocate"
              checked={form.ready_to_relocate}
              onChange={(e) => set("ready_to_relocate", e.target.checked)}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            <label
              htmlFor="ready_to_relocate"
              className="text-sm text-foreground select-none"
            >
              Ready to relocate
            </label>
          </div>
        </div>
      </section>

      {/* Professional Section */}
      <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="text-sm font-medium text-foreground mb-3">
          Professional
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field
            label="Years of Experience"
            value={form.years_experience}
            onChange={(v) => set("years_experience", v)}
            type="number"
            placeholder="5"
          />
          <Field
            label="Highest Qualification"
            value={form.highest_qualification}
            onChange={(v) => set("highest_qualification", v)}
            placeholder="B.Tech Computer Science"
          />
          <Field
            label="Current CTC (LPA)"
            value={form.current_ctc_lpa}
            onChange={(v) => set("current_ctc_lpa", v)}
            type="number"
            placeholder="12.5"
          />
          <Field
            label="Expected CTC (LPA)"
            value={form.expected_ctc_lpa}
            onChange={(v) => set("expected_ctc_lpa", v)}
            type="number"
            placeholder="15"
          />
          <Field
            label="Notice Period (days)"
            value={form.notice_period_days}
            onChange={(v) => set("notice_period_days", v)}
            type="number"
            placeholder="30"
          />
        </div>
      </section>

      {/* Skills & Experience Section */}
      <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="text-sm font-medium text-foreground mb-3">
          Skills & Experience
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field
            label="Tech Stack"
            value={form.tech_stack}
            onChange={(v) => set("tech_stack", v)}
            placeholder="React, Node.js, TypeScript"
          />
          <Field
            label="Languages Known"
            value={form.languages_known}
            onChange={(v) => set("languages_known", v)}
            placeholder="English, Hindi"
          />
        </div>
        <div className="mt-4 space-y-4">
          <TextareaField
            label="Previous Work Experience"
            value={form.previous_work_exp}
            onChange={(v) => set("previous_work_exp", v)}
            placeholder="Describe your previous roles and responsibilities..."
          />
          <TextareaField
            label="About Self"
            value={form.about_self}
            onChange={(v) => set("about_self", v)}
            placeholder="Brief summary about yourself..."
          />
          <TextareaField
            label="Motivation to Change"
            value={form.motivation_to_change}
            onChange={(v) => set("motivation_to_change", v)}
            placeholder="Why are you looking for a change?"
          />
        </div>
      </section>

      {/* Links Section */}
      <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="text-sm font-medium text-foreground mb-3">Links</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field
            label="LinkedIn URL"
            value={form.linkedin_url}
            onChange={(v) => set("linkedin_url", v)}
            placeholder="https://linkedin.com/in/..."
          />
          <Field
            label="GitHub ID"
            value={form.github_id}
            onChange={(v) => set("github_id", v)}
            placeholder="octocat"
          />
          <Field
            label="Work Samples URL"
            value={form.work_samples_url}
            onChange={(v) => set("work_samples_url", v)}
            placeholder="https://portfolio.example.com"
          />
        </div>
      </section>

      {/* Bottom Save */}
      <div className="flex justify-end pb-6">{saveButton}</div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Helper components
 * --------------------------------------------------------------------------- */

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <label className="text-xs text-muted-foreground mb-1 block">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        step={type === "number" ? "any" : undefined}
        className={
          "h-9 w-full rounded-md border border-input bg-secondary/30 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" +
          (disabled ? " disabled:opacity-50 disabled:cursor-not-allowed" : "")
        }
      />
    </div>
  );
}

function TextareaField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-xs text-muted-foreground mb-1 block">
        {label}
      </label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
        className="w-full resize-y rounded-md border border-input bg-secondary/30 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      />
    </div>
  );
}
