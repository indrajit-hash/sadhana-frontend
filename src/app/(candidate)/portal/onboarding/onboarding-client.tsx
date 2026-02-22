"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import {
  Loader2,
  Upload,
  FileText,
  X,
  Check,
  ChevronRight,
  ChevronLeft,
  User,
  Briefcase,
  Code,
  FileUp,
} from "lucide-react";

const supabase = createClient();

const STEPS = [
  { label: "Basics", icon: User },
  { label: "Professional", icon: Briefcase },
  { label: "Skills", icon: Code },
  { label: "Resume", icon: FileUp },
] as const;

interface CandidateData {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  city_of_residence: string | null;
  years_experience: number | null;
  highest_qualification: string | null;
  expected_ctc_lpa: number | null;
  notice_period_days: number | null;
  tech_stack: string | null;
  about_self: string | null;
  resume_url: string | null;
  linkedin_url: string | null;
}

interface OnboardingClientProps {
  candidate: CandidateData | null;
  userId: string;
  userEmail: string;
}

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 80 : -80,
    opacity: 0,
  }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({
    x: direction > 0 ? -80 : 80,
    opacity: 0,
  }),
} as const;

export default function OnboardingClient({
  candidate,
  userId,
  userEmail,
}: OnboardingClientProps) {
  const auth = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [saving, setSaving] = useState(false);
  const [candidateId, setCandidateId] = useState<string | null>(
    candidate?.id ?? null
  );
  const [done, setDone] = useState(false);

  // Resume upload state
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<
    "idle" | "uploading" | "done"
  >("idle");

  // Form fields
  const [fullName, setFullName] = useState(candidate?.full_name ?? "");
  const [email] = useState(candidate?.email ?? userEmail);
  const [phone, setPhone] = useState(candidate?.phone ?? "");
  const [city, setCity] = useState(candidate?.city_of_residence ?? "");

  const [yearsExp, setYearsExp] = useState(
    candidate?.years_experience?.toString() ?? ""
  );
  const [qualification, setQualification] = useState(
    candidate?.highest_qualification ?? ""
  );
  const [expectedCtc, setExpectedCtc] = useState(
    candidate?.expected_ctc_lpa?.toString() ?? ""
  );
  const [noticePeriod, setNoticePeriod] = useState(
    candidate?.notice_period_days?.toString() ?? ""
  );

  const [techStack, setTechStack] = useState(candidate?.tech_stack ?? "");
  const [aboutSelf, setAboutSelf] = useState(candidate?.about_self ?? "");

  const [resumeUrl, setResumeUrl] = useState(candidate?.resume_url ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(
    candidate?.linkedin_url ?? ""
  );

  // Build payload for current step
  function buildPayload() {
    return {
      full_name: fullName.trim() || null,
      phone: phone.trim() || null,
      city_of_residence: city.trim() || null,
      years_experience: yearsExp ? parseFloat(yearsExp) : null,
      highest_qualification: qualification.trim() || null,
      expected_ctc_lpa: expectedCtc ? parseFloat(expectedCtc) : null,
      notice_period_days: noticePeriod ? parseInt(noticePeriod) : null,
      tech_stack: techStack.trim() || null,
      about_self: aboutSelf.trim() || null,
      resume_url: resumeUrl.trim() || null,
      linkedin_url: linkedinUrl.trim() || null,
    };
  }

  async function saveProgress() {
    setSaving(true);
    const payload = buildPayload();

    if (candidateId) {
      const { error } = await supabase
        .from("candidates")
        .update(payload)
        .eq("id", candidateId);
      if (error) {
        toast.error(`Save failed: ${error.message}`);
        setSaving(false);
        return false;
      }
    } else {
      const { data, error } = await supabase
        .from("candidates")
        .insert({
          ...payload,
          email: userEmail,
          user_id: userId,
          organization_id: auth.organizationId,
          source_name: "Career Portal",
        })
        .select("id")
        .single();
      if (error) {
        toast.error(`Save failed: ${error.message}`);
        setSaving(false);
        return false;
      }
      setCandidateId(data.id);
    }

    setSaving(false);
    return true;
  }

  async function handleNext() {
    if (step === 0 && !fullName.trim()) {
      toast.error("Please enter your name");
      return;
    }

    const ok = await saveProgress();
    if (!ok) return;

    if (step < STEPS.length - 1) {
      setDirection(1);
      setStep((s) => s + 1);
    } else {
      // Final step — show completion
      setDone(true);
      setTimeout(() => router.push("/portal"), 2000);
    }
  }

  function handleBack() {
    if (step > 0) {
      setDirection(-1);
      setStep((s) => s - 1);
    }
  }

  // Resume upload handler
  async function handleResumeSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 4 * 1024 * 1024) {
      toast.error("File too large. Maximum size is 4MB.");
      return;
    }
    if (!file.name.match(/\.(pdf|docx|doc)$/i)) {
      toast.error("Please upload a PDF or DOCX file.");
      return;
    }

    setResumeFile(file);
    setUploadStatus("uploading");

    // Ensure candidate record exists before upload
    let currentId = candidateId;
    if (!currentId) {
      const payload = buildPayload();
      const { data, error } = await supabase
        .from("candidates")
        .insert({
          ...payload,
          email: userEmail,
          user_id: userId,
          organization_id: auth.organizationId,
          source_name: "Career Portal",
        })
        .select("id")
        .single();

      if (error) {
        toast.error(`Could not create profile: ${error.message}`);
        setUploadStatus("idle");
        return;
      }
      currentId = data.id;
      setCandidateId(data.id);
    }

    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `${currentId}/${Date.now()}-${sanitizedName}`;

    const { error: uploadError } = await supabase.storage
      .from("resumes")
      .upload(filePath, file);

    if (uploadError) {
      toast.error(`Upload failed: ${uploadError.message}`);
      setUploadStatus("idle");
      return;
    }

    const { data: urlData } = supabase.storage
      .from("resumes")
      .getPublicUrl(filePath);

    setResumeUrl(urlData.publicUrl);

    // Save the URL to the record
    await supabase
      .from("candidates")
      .update({ resume_url: urlData.publicUrl })
      .eq("id", currentId);

    setUploadStatus("done");
    toast.success("Resume uploaded");
  }

  function removeResume() {
    setResumeFile(null);
    setResumeUrl("");
    setUploadStatus("idle");
  }

  // ── Completion screen ──
  if (done) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" as const }}
          className="text-center space-y-4"
        >
          <div className="mx-auto w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center">
            <Check className="w-8 h-8 text-green-500" />
          </div>
          <h2 className="text-xl font-semibold text-foreground">
            You&apos;re all set!
          </h2>
          <p className="text-sm text-muted-foreground">
            Redirecting to your dashboard...
          </p>
        </motion.div>
      </div>
    );
  }

  // ── Progress bar ──
  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="max-w-lg mx-auto px-4 py-8">
      {/* Progress indicator */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const isActive = i === step;
            const isDone = i < step;
            return (
              <div key={s.label} className="flex flex-col items-center gap-1">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isDone
                      ? "bg-green-500/10 text-green-600"
                      : isActive
                        ? "bg-primary/10 text-primary ring-2 ring-primary/30"
                        : "bg-secondary text-muted-foreground"
                  }`}
                >
                  {isDone ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </div>
                <span
                  className={`text-[10px] font-medium ${
                    isActive ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-primary rounded-full"
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4, ease: "easeOut" as const }}
          />
        </div>
      </div>

      {/* Step content */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={step}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.3, ease: "easeOut" as const }}
          className="space-y-5"
        >
          {step === 0 && (
            <>
              <StepHeader
                title="Let's start with the basics"
                subtitle="Tell us a bit about yourself"
              />
              <Field label="Full name" value={fullName} onChange={setFullName} placeholder="e.g. Priya Sharma" />
              <Field label="Email" value={email} onChange={() => {}} disabled />
              <Field label="Phone" value={phone} onChange={setPhone} placeholder="+91 98765 43210" />
              <Field label="City" value={city} onChange={setCity} placeholder="e.g. Bangalore" />
            </>
          )}

          {step === 1 && (
            <>
              <StepHeader
                title="Professional background"
                subtitle="Help us understand your experience"
              />
              <Field label="Years of experience" value={yearsExp} onChange={setYearsExp} type="number" placeholder="e.g. 4" />
              <Field label="Highest qualification" value={qualification} onChange={setQualification} placeholder="e.g. B.Tech Computer Science" />
              <Field label="Expected CTC (LPA)" value={expectedCtc} onChange={setExpectedCtc} type="number" placeholder="e.g. 18" />
              <Field label="Notice period (days)" value={noticePeriod} onChange={setNoticePeriod} type="number" placeholder="e.g. 30" />
            </>
          )}

          {step === 2 && (
            <>
              <StepHeader
                title="Skills & background"
                subtitle="What do you bring to the table?"
              />
              <Field label="Tech stack" value={techStack} onChange={setTechStack} placeholder="e.g. React, Node.js, Python, AWS" />
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  About yourself
                </label>
                <textarea
                  value={aboutSelf}
                  onChange={(e) => setAboutSelf(e.target.value)}
                  placeholder="A brief intro — what drives you, what you're good at..."
                  rows={4}
                  className="w-full resize-y rounded-md border border-input bg-secondary/30 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                />
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <StepHeader
                title="Almost done!"
                subtitle="Upload your resume and add your LinkedIn"
              />

              {/* Resume upload */}
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Resume
                </label>
                {resumeUrl && !resumeFile ? (
                  <div className="flex items-center gap-2 rounded-md border border-input bg-secondary/30 p-3">
                    <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="text-sm text-foreground truncate flex-1">
                      Resume uploaded
                    </span>
                    <button
                      onClick={removeResume}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : resumeFile ? (
                  <div className="flex items-center gap-2 rounded-md border border-input bg-secondary/30 p-3">
                    <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="text-sm text-foreground truncate flex-1">
                      {resumeFile.name}
                    </span>
                    {uploadStatus === "uploading" && (
                      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                    )}
                    {uploadStatus === "done" && (
                      <Check className="w-4 h-4 text-green-500" />
                    )}
                    <button
                      onClick={removeResume}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center gap-2 rounded-md border border-dashed border-input bg-secondary/30 p-4 cursor-pointer hover:bg-secondary/50 transition-colors">
                    <Upload className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-foreground">
                        Click to upload
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PDF or DOCX, max 4MB
                      </p>
                    </div>
                    <input
                      type="file"
                      accept=".pdf,.docx,.doc"
                      onChange={handleResumeSelect}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <Field
                label="LinkedIn URL"
                value={linkedinUrl}
                onChange={setLinkedinUrl}
                placeholder="https://linkedin.com/in/your-profile"
              />
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation buttons */}
      <div className="flex items-center justify-between mt-8">
        <div>
          {step > 0 ? (
            <Button variant="ghost" onClick={handleBack} disabled={saving}>
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          ) : (
            <Button
              variant="ghost"
              onClick={async () => {
                // Create minimal record so dashboard doesn't redirect back
                if (!candidateId) {
                  await supabase
                    .from("candidates")
                    .insert({
                      email: userEmail,
                      user_id: userId,
                      organization_id: auth.organizationId,
                      source_name: "Career Portal",
                    });
                }
                router.push("/portal");
              }}
              className="text-muted-foreground"
            >
              Skip for now
            </Button>
          )}
        </div>
        <Button onClick={handleNext} disabled={saving}>
          {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {step === STEPS.length - 1 ? "Finish" : "Next"}
          {step < STEPS.length - 1 && <ChevronRight className="w-4 h-4 ml-1" />}
        </Button>
      </div>
    </div>
  );
}

// ── Helper components ──

function StepHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-1">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </div>
  );
}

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
          "h-9 w-full rounded-md border border-input bg-secondary/30 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all" +
          (disabled ? " disabled:opacity-50 disabled:cursor-not-allowed" : "")
        }
      />
    </div>
  );
}
