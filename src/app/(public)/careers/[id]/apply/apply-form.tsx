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

const inputClass =
  "w-full bg-zinc-900/50 border border-zinc-800 rounded-lg px-4 py-3 text-white placeholder-zinc-500 focus:border-[#227774] focus:outline-none transition-colors";
const labelClass = "block text-sm font-medium text-zinc-300 mb-1.5";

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
            <CheckCircle className="w-16 h-16 text-[#227774] mx-auto mb-6" />
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-3" style={{ fontFamily: "var(--font-heading)" }}>
              Application Submitted!
            </h2>
            <p className="text-zinc-400 mb-8 leading-relaxed">
              Thank you for applying for{" "}
              <span className="text-zinc-200 font-medium">{jr.position_name_text}</span>.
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
          className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-[#227774] transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {jr.position_name_text}
        </Link>

        {/* Form heading */}
        <h1
          className="text-3xl md:text-4xl font-bold text-white mb-10"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          Apply for{" "}
          <span className="gradient-text">{jr.position_name_text}</span>
        </h1>

        <form onSubmit={handleSubmit} className="space-y-10">
          {/* ─── Personal Info ─── */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-4" style={{ fontFamily: "var(--font-heading)" }}>
              Personal Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="full_name" className={labelClass}>
                  Full Name <span className="text-red-400">*</span>
                </label>
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  required
                  placeholder="John Doe"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="email" className={labelClass}>
                  Email <span className="text-red-400">*</span>
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="john@example.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="phone" className={labelClass}>
                  Phone <span className="text-red-400">*</span>
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="linkedin_url" className={labelClass}>
                  LinkedIn URL
                </label>
                <input
                  id="linkedin_url"
                  name="linkedin_url"
                  type="text"
                  placeholder="https://linkedin.com/in/johndoe"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* ─── Location ─── */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-4" style={{ fontFamily: "var(--font-heading)" }}>
              Location
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="city_of_residence" className={labelClass}>
                  City
                </label>
                <input
                  id="city_of_residence"
                  name="city_of_residence"
                  type="text"
                  placeholder="Mumbai"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="country_of_residence" className={labelClass}>
                  Country
                </label>
                <input
                  id="country_of_residence"
                  name="country_of_residence"
                  type="text"
                  placeholder="India"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* ─── Professional ─── */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-4" style={{ fontFamily: "var(--font-heading)" }}>
              Professional Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="years_experience" className={labelClass}>
                  Years of Experience
                </label>
                <input
                  id="years_experience"
                  name="years_experience"
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="5"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="current_ctc_lpa" className={labelClass}>
                  Current CTC (LPA)
                </label>
                <input
                  id="current_ctc_lpa"
                  name="current_ctc_lpa"
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="12.5"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="highest_qualification" className={labelClass}>
                  Highest Qualification
                </label>
                <input
                  id="highest_qualification"
                  name="highest_qualification"
                  type="text"
                  placeholder="B.Tech in Computer Science"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="tech_stack" className={labelClass}>
                  Tech Stack
                </label>
                <input
                  id="tech_stack"
                  name="tech_stack"
                  type="text"
                  placeholder="React, TypeScript, Node.js..."
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* ─── Resume ─── */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-4" style={{ fontFamily: "var(--font-heading)" }}>
              Resume
            </h3>
            <div
              className="lux-surface p-6 cursor-pointer hover:border-[#227774] transition-colors"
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
                  <div className="w-10 h-10 rounded-lg bg-[#227774]/15 flex items-center justify-center flex-shrink-0">
                    <Upload className="w-5 h-5 text-[#227774]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-zinc-500">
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
                    className="ml-auto text-xs text-zinc-500 hover:text-red-400 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="text-center py-4">
                  <Upload className="w-8 h-8 text-zinc-500 mx-auto mb-3" />
                  <p className="text-sm text-zinc-400 mb-1">
                    Click to upload your resume
                  </p>
                  <p className="text-xs text-zinc-600">
                    Accepted formats: PDF, DOCX (max 4MB)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* ─── About ─── */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-4" style={{ fontFamily: "var(--font-heading)" }}>
              About You
            </h3>
            <div>
              <label htmlFor="about_self" className={labelClass}>
                Tell us about yourself
              </label>
              <textarea
                id="about_self"
                name="about_self"
                rows={4}
                placeholder="Tell us about yourself and why you're interested..."
                className={inputClass + " resize-none"}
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
