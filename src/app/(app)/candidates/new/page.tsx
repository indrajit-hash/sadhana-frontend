"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, Upload, FileText, X, Sparkles } from "lucide-react";
import type { ParsedResume } from "@/lib/resume-parse-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

const supabase = createClient();

export default function NewCandidatePage() {
  const router = useRouter();
  const auth = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    city_of_residence: "",
    country_of_residence: "",
    years_experience: "",
    current_ctc_lpa: "",
    expected_ctc_lpa: "",
    notice_period_days: "",
    tech_stack: "",
    linkedin_url: "",
    highest_qualification: "",
    about_self: "",
    source_name: "Manual Entry",
  });

  // Resume upload state
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [extractionStatus, setExtractionStatus] = useState<
    "idle" | "extracting" | "parsing" | "done" | "error"
  >("idle");
  const [extractionError, setExtractionError] = useState("");

  const set = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleResumeSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
        throw new Error(errorData.error || "Failed to extract text from resume");
      }

      const { text } = await extractRes.json();
      if (!text) {
        setExtractionStatus("done");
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

          // Auto-fill empty form fields with parsed data
          setForm((prev) => ({
            ...prev,
            full_name: prev.full_name || parsed.full_name || "",
            email: prev.email || parsed.email || "",
            phone: prev.phone || parsed.phone || "",
            city_of_residence: prev.city_of_residence || parsed.city_of_residence || "",
            country_of_residence: prev.country_of_residence || parsed.country_of_residence || "",
            years_experience: prev.years_experience || (parsed.years_experience?.toString() ?? ""),
            tech_stack: prev.tech_stack || parsed.tech_stack || "",
            linkedin_url: prev.linkedin_url || parsed.linkedin_url || "",
            highest_qualification: prev.highest_qualification || parsed.highest_qualification || "",
          }));

          toast.success("Resume analyzed! Fields auto-filled where possible.");
        }
      } catch {
        // Parsing failed silently - user can still fill manually
      }

      setExtractionStatus("done");
    } catch (err: unknown) {
      console.error("Resume extraction error:", err);
      setExtractionStatus("error");
      setExtractionError("Could not extract text from resume");
    }
  };

  const clearResume = () => {
    setResumeFile(null);
    setResumeText("");
    setExtractionStatus("idle");
    setExtractionError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      toast.error("Name is required");
      return;
    }
    setLoading(true);

    const payload: any = {
      organization_id: auth.organizationId,
      full_name: form.full_name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      city_of_residence: form.city_of_residence.trim() || null,
      country_of_residence: form.country_of_residence.trim() || null,
      years_experience: form.years_experience
        ? parseFloat(form.years_experience)
        : null,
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
      linkedin_url: form.linkedin_url.trim() || null,
      highest_qualification: form.highest_qualification.trim() || null,
      about_self: form.about_self.trim() || null,
      source_name: form.source_name,
      general_status: "New",
    };

    // Step 1: Insert candidate
    const { data, error } = await supabase
      .from("candidates")
      .insert(payload)
      .select("id")
      .single();

    if (error) {
      setLoading(false);
      toast.error(`Failed to create candidate: ${error.message}`);
      return;
    }

    const candidateId = data.id;

    // Log creation activity
    await supabase.from("activity_log").insert({
      organization_id: auth.organizationId,
      entity_type: "candidate",
      entity_id: candidateId,
      event_type: "created",
      actor_id: auth.id ?? null,
    });

    // Step 2: Upload resume if provided
    if (resumeFile) {
      try {
        const sanitizedName = resumeFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const filePath = `${candidateId}/${Date.now()}-${sanitizedName}`;

        const { error: uploadError } = await supabase.storage
          .from("resumes")
          .upload(filePath, resumeFile);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from("resumes")
          .getPublicUrl(filePath);

        await supabase
          .from("candidates")
          .update({ resume_url: urlData.publicUrl })
          .eq("id", candidateId);

        // Step 3: Extract text and save to database
        const extractFormData = new FormData();
        extractFormData.append("file", resumeFile);
        try {
          const extractRes = await fetch("/api/resume/extract", {
            method: "POST",
            body: extractFormData,
          });
          if (extractRes.ok) {
            const { text } = await extractRes.json();
            if (text) {
              await supabase
                .from("candidates")
                .update({ resume_text: text })
                .eq("id", candidateId);
            }
          }
          // Silently ignore extraction failures - user can re-upload later
        } catch {
          // Extraction failed silently - user can trigger manually later
        }
      } catch (err: any) {
        console.error("Resume upload error:", err);
        toast.error(
          "Candidate created, but resume upload failed. You can re-upload later."
        );
      }
    }

    setLoading(false);
    toast.success("Candidate created");
    router.push(`/candidates/${candidateId}`);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-border px-6 py-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/candidates">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back
          </Link>
        </Button>
        <Separator orientation="vertical" className="h-5" />
        <h1 className="text-base font-semibold tracking-tight">Add Candidate</h1>
      </div>

      <div className="flex-1 overflow-auto">
        <form
          onSubmit={handleSubmit}
          className="mx-auto max-w-2xl space-y-6 px-6 py-6"
        >
          {/* Basic info */}
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Basic Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 sm:col-span-1">
                <label className="text-xs text-muted-foreground mb-1 block">
                  Full Name *
                </label>
                <Input
                  value={form.full_name}
                  onChange={(e) => set("full_name", e.target.value)}
                  placeholder="John Doe"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="text-xs text-muted-foreground mb-1 block">
                  Email
                </label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="john@example.com"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Phone
                </label>
                <Input
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  LinkedIn URL
                </label>
                <Input
                  value={form.linkedin_url}
                  onChange={(e) => set("linkedin_url", e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className="h-9 bg-secondary/30"
                />
              </div>
            </div>
          </div>

          {/* Location */}
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Location
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  City
                </label>
                <Input
                  value={form.city_of_residence}
                  onChange={(e) => set("city_of_residence", e.target.value)}
                  placeholder="Bangalore"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Country
                </label>
                <Input
                  value={form.country_of_residence}
                  onChange={(e) => set("country_of_residence", e.target.value)}
                  placeholder="India"
                  className="h-9 bg-secondary/30"
                />
              </div>
            </div>
          </div>

          {/* Professional */}
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Professional
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Years of Experience
                </label>
                <Input
                  type="number"
                  step="0.5"
                  value={form.years_experience}
                  onChange={(e) => set("years_experience", e.target.value)}
                  placeholder="5"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Current CTC (LPA)
                </label>
                <Input
                  type="number"
                  step="0.1"
                  value={form.current_ctc_lpa}
                  onChange={(e) => set("current_ctc_lpa", e.target.value)}
                  placeholder="12.5"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Expected CTC (LPA)
                </label>
                <Input
                  type="number"
                  step="0.1"
                  value={form.expected_ctc_lpa}
                  onChange={(e) => set("expected_ctc_lpa", e.target.value)}
                  placeholder="15"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Notice Period (days)
                </label>
                <Input
                  type="number"
                  value={form.notice_period_days}
                  onChange={(e) => set("notice_period_days", e.target.value)}
                  placeholder="30"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Highest Qualification
                </label>
                <Input
                  value={form.highest_qualification}
                  onChange={(e) => set("highest_qualification", e.target.value)}
                  placeholder="B.Tech Computer Science"
                  className="h-9 bg-secondary/30"
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="text-xs text-muted-foreground mb-1 block">
                Tech Stack (comma-separated)
              </label>
              <Input
                value={form.tech_stack}
                onChange={(e) => set("tech_stack", e.target.value)}
                placeholder="React, Node.js, TypeScript, PostgreSQL"
                className="h-9 bg-secondary/30"
              />
            </div>
          </div>

          {/* Resume Upload */}
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Resume
            </h3>
            <div className="rounded-lg border border-dashed border-border p-5">
              {!resumeFile ? (
                <div className="flex flex-col items-center text-center">
                  <Upload className="h-7 w-7 text-muted-foreground/40 mb-2" />
                  <p className="text-sm text-muted-foreground mb-3">
                    Upload a PDF or DOCX resume to extract searchable text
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
                        Extracting text...
                      </span>
                    )}
                    {extractionStatus === "parsing" && (
                      <span className="text-xs text-purple-400 shrink-0 flex items-center gap-1">
                        <Sparkles className="h-3 w-3 animate-pulse" />
                        Analyzing resume...
                      </span>
                    )}
                    {extractionStatus === "done" && (
                      <span className="text-xs text-green-400 shrink-0">
                        Ready to upload
                      </span>
                    )}
                    {extractionStatus === "error" && (
                      <span className="text-xs text-red-400 shrink-0">
                        {extractionError || "Extraction failed"}
                      </span>
                    )}
                    {extractionStatus === "idle" && (
                      <span className="text-xs text-yellow-400 shrink-0">
                        Processing...
                      </span>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="ml-auto h-6 w-6 p-0 shrink-0"
                      onClick={clearResume}
                      disabled={extractionStatus === "extracting" || extractionStatus === "parsing"}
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
          </div>

          {/* About */}
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Additional
            </h3>
            <label className="text-xs text-muted-foreground mb-1 block">
              About / Notes
            </label>
            <textarea
              value={form.about_self}
              onChange={(e) => set("about_self", e.target.value)}
              placeholder="Brief summary about the candidate..."
              rows={3}
              className="w-full rounded-md border border-input bg-secondary/30 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" asChild>
              <Link href="/candidates">Cancel</Link>
            </Button>
            <Button
              type="submit"
              disabled={loading}
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Candidate
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
