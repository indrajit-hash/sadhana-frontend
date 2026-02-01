"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { CheckCircle, ArrowLeft, Loader2, Upload } from "lucide-react";
import { PubContainer } from "@/components/public/ui/pub-container";
import { PubButton, PubLinkButton } from "@/components/public/ui/pub-button";
import { toast } from "sonner";

interface ApplyFormProps {
  jr: {
    id: string;
    jr_number: string;
    position_name_text: string;
  };
}

const inputBase =
  "w-full rounded-lg px-4 py-3 focus:outline-none transition-colors";
const inputStyle: React.CSSProperties = {
  backgroundColor: "var(--pub-surface)",
  border: "1px solid var(--pub-border)",
  color: "var(--pub-fg)",
};
const labelBase = "block text-sm font-medium mb-1.5";
const labelStyle: React.CSSProperties = { color: "var(--pub-fg-muted)" };

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ApplyForm({ jr }: ApplyFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);

    try {
      const form = e.currentTarget;
      const formData = new FormData(form);
      formData.set("job_requisition_id", jr.id);

      if (selectedFile) {
        formData.set("resume", selectedFile);
      }

      const res = await fetch("/api/apply", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to submit application");
      }

      setSubmitted(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (file) {
      if (file.size > 4 * 1024 * 1024) {
        toast.error("File size must be under 4MB");
        e.target.value = "";
        setSelectedFile(null);
        return;
      }
      const ext = file.name.toLowerCase();
      if (!ext.endsWith(".pdf") && !ext.endsWith(".docx") && !ext.endsWith(".doc")) {
        toast.error("Please upload a PDF or DOCX file");
        e.target.value = "";
        setSelectedFile(null);
        return;
      }
    }
    setSelectedFile(file);
  }

  /* ─── Success State ─── */
  if (submitted) {
    return (
      <section className="py-20 min-h-[60vh] flex items-center">
        <PubContainer size="md">
          <div className="lux-surface p-10 md:p-14 text-center max-w-xl mx-auto">
            <CheckCircle className="w-16 h-16 mx-auto mb-6" style={{ color: "var(--pub-accent)" }} />
            <h2 className="text-2xl md:text-3xl font-bold mb-3" style={{ fontFamily: "var(--font-heading)", color: "var(--pub-fg)" }}>
              Application Submitted!
            </h2>
            <p className="mb-8 leading-relaxed" style={{ color: "var(--pub-fg-muted)" }}>
              Thank you for applying for{" "}
              <span className="font-medium" style={{ color: "var(--pub-fg)" }}>{jr.position_name_text}</span>.
              We&apos;ll review your application and get back to you.
            </p>
            <PubLinkButton href="/careers" variant="primary" size="lg">
              Browse More Positions
            </PubLinkButton>
          </div>
        </PubContainer>
      </section>
    );
  }

  /* ─── Form ─── */
  return (
    <section className="py-16 md:py-20">
      <PubContainer size="md">
        {/* Back link */}
        <Link
          href={`/careers/${jr.id}`}
          className="inline-flex items-center gap-2 text-sm transition-colors mb-8"
          style={{ color: "var(--pub-fg-muted)" }}
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {jr.position_name_text}
        </Link>

        {/* Form heading */}
        <h1
          className="text-3xl md:text-4xl font-bold mb-10"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          Apply for{" "}
          <span className="gradient-text">{jr.position_name_text}</span>
        </h1>

        <form onSubmit={handleSubmit} className="space-y-10">
          {/* ─── Personal Info ─── */}
          <div>
            <h3 className="text-lg font-semibold mb-4" style={{ fontFamily: "var(--font-heading)", color: "var(--pub-fg)" }}>
              Personal Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="full_name" className={labelBase} style={labelStyle}>
                  Full Name <span className="text-red-400">*</span>
                </label>
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  required
                  placeholder="John Doe"
                  className={inputBase} style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="email" className={labelBase} style={labelStyle}>
                  Email <span className="text-red-400">*</span>
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="john@example.com"
                  className={inputBase} style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="phone" className={labelBase} style={labelStyle}>
                  Phone <span className="text-red-400">*</span>
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  className={inputBase} style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="linkedin_url" className={labelBase} style={labelStyle}>
                  LinkedIn URL
                </label>
                <input
                  id="linkedin_url"
                  name="linkedin_url"
                  type="text"
                  placeholder="https://linkedin.com/in/johndoe"
                  className={inputBase} style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* ─── Location ─── */}
          <div>
            <h3 className="text-lg font-semibold mb-4" style={{ fontFamily: "var(--font-heading)", color: "var(--pub-fg)" }}>
              Location
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="city_of_residence" className={labelBase} style={labelStyle}>
                  City
                </label>
                <input
                  id="city_of_residence"
                  name="city_of_residence"
                  type="text"
                  placeholder="Mumbai"
                  className={inputBase} style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="country_of_residence" className={labelBase} style={labelStyle}>
                  Country
                </label>
                <input
                  id="country_of_residence"
                  name="country_of_residence"
                  type="text"
                  placeholder="India"
                  className={inputBase} style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* ─── Professional ─── */}
          <div>
            <h3 className="text-lg font-semibold mb-4" style={{ fontFamily: "var(--font-heading)", color: "var(--pub-fg)" }}>
              Professional Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="years_experience" className={labelBase} style={labelStyle}>
                  Years of Experience
                </label>
                <input
                  id="years_experience"
                  name="years_experience"
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="5"
                  className={inputBase} style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="current_ctc_lpa" className={labelBase} style={labelStyle}>
                  Current CTC (LPA)
                </label>
                <input
                  id="current_ctc_lpa"
                  name="current_ctc_lpa"
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="12.5"
                  className={inputBase} style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="highest_qualification" className={labelBase} style={labelStyle}>
                  Highest Qualification
                </label>
                <input
                  id="highest_qualification"
                  name="highest_qualification"
                  type="text"
                  placeholder="B.Tech in Computer Science"
                  className={inputBase} style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="tech_stack" className={labelBase} style={labelStyle}>
                  Tech Stack
                </label>
                <input
                  id="tech_stack"
                  name="tech_stack"
                  type="text"
                  placeholder="React, TypeScript, Node.js..."
                  className={inputBase} style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* ─── Resume ─── */}
          <div>
            <h3 className="text-lg font-semibold mb-4" style={{ fontFamily: "var(--font-heading)", color: "var(--pub-fg)" }}>
              Resume
            </h3>
            <div
              className="lux-surface p-6 cursor-pointer transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                name="resume"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                className="hidden"
              />
              {selectedFile ? (
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "var(--pub-accent-soft)" }}>
                    <Upload className="w-5 h-5" style={{ color: "var(--pub-accent)" }} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: "var(--pub-fg)" }}>
                      {selectedFile.name}
                    </p>
                    <p className="text-xs" style={{ color: "var(--pub-fg-subtle)" }}>
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="ml-auto text-xs hover:text-red-400 transition-colors"
                    style={{ color: "var(--pub-fg-subtle)" }}
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="text-center py-4">
                  <Upload className="w-8 h-8 mx-auto mb-3" style={{ color: "var(--pub-fg-subtle)" }} />
                  <p className="text-sm mb-1" style={{ color: "var(--pub-fg-muted)" }}>
                    Click to upload your resume
                  </p>
                  <p className="text-xs" style={{ color: "var(--pub-fg-subtle)" }}>
                    Accepted formats: PDF, DOCX (max 4MB)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* ─── About ─── */}
          <div>
            <h3 className="text-lg font-semibold mb-4" style={{ fontFamily: "var(--font-heading)", color: "var(--pub-fg)" }}>
              About You
            </h3>
            <div>
              <label htmlFor="about_self" className={labelBase} style={labelStyle}>
                Tell us about yourself
              </label>
              <textarea
                id="about_self"
                name="about_self"
                rows={4}
                placeholder="Tell us about yourself and why you're interested..."
                className={inputBase + " resize-none"} style={inputStyle}
              />
            </div>
          </div>

          {/* ─── Submit ─── */}
          <PubButton
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="w-full"
          >
            {submitting ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Submitting...
              </span>
            ) : (
              "Submit Application"
            )}
          </PubButton>
        </form>
      </PubContainer>
    </section>
  );
}
