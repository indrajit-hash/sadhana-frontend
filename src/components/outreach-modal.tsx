"use client";

import { useState, useEffect } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import type { EmailTemplate, CandidateCommunication } from "@/lib/outreach-types";
import { replaceTemplateVariables } from "@/lib/outreach-types";

interface OutreachModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: {
    id: string;
    full_name: string | null;
    first_name: string | null;
    email: string | null;
    phone: string | null;
    city_of_residence: string | null;
    country_of_residence: string | null;
    years_experience: number | null;
    current_ctc_lpa: number | null;
    expected_ctc_lpa: number | null;
    notice_period_days: number | null;
    tech_stack: string | null;
    highest_qualification: string | null;
    linkedin_url: string | null;
    position_name: string | null;
    suitable_for_jr: string | null;
    suitable_for_client: string | null;
    end_user_client: string | null;
    organization_id: string;
    // CNX-specific
    cnx_workday_link: string | null;
    cnx_requisition_id: string | null;
    cnx_job_function: string | null;
    cnx_comp_grade: string | null;
  };
  templates: EmailTemplate[];
  onSent?: (communication: CandidateCommunication) => void;
  suggestedCategory?: string;
}

export function OutreachModal({
  open,
  onOpenChange,
  candidate,
  templates,
  onSent,
  suggestedCategory,
}: OutreachModalProps) {
  const user = useAuth();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("__custom__");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const vars: Record<string, string> = {
    // Personal
    candidate_name: candidate.full_name || "there",
    first_name: candidate.first_name || candidate.full_name?.split(" ")[0] || "there",
    email: candidate.email || "",
    phone: candidate.phone || "",
    city: candidate.city_of_residence || "",
    country: candidate.country_of_residence || "",
    // Professional
    years_exp: candidate.years_experience?.toString() || "",
    current_ctc: candidate.current_ctc_lpa?.toString() || "",
    expected_ctc: candidate.expected_ctc_lpa?.toString() || "",
    notice_period: candidate.notice_period_days?.toString() || "",
    tech_stack: candidate.tech_stack || "",
    qualification: candidate.highest_qualification || "",
    linkedin: candidate.linkedin_url || "",
    // Context
    position: candidate.position_name || "[Position]",
    company: candidate.suitable_for_client || candidate.end_user_client || "[Company]",
    recruiter_name: user.displayName || "Recruiter",
    jr_number: candidate.suitable_for_jr || "",
    // CNX-specific
    cnx_workday_link: candidate.cnx_workday_link || "",
    cnx_requisition_id: candidate.cnx_requisition_id || "",
    cnx_job_function: candidate.cnx_job_function || "",
    cnx_comp_grade: candidate.cnx_comp_grade || "",
  };

  // Auto-select a template matching suggestedCategory when modal opens
  useEffect(() => {
    if (open && suggestedCategory) {
      const match = templates.find((t) => t.category === suggestedCategory);
      if (match) {
        setSelectedTemplateId(match.id);
        setSubject(replaceTemplateVariables(match.subject, vars));
        setBody(replaceTemplateVariables(match.body, vars));
        return;
      }
    }
    if (open) {
      setSelectedTemplateId("__custom__");
      setSubject("");
      setBody("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, suggestedCategory]);

  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplateId(templateId);
    if (templateId === "__custom__") {
      setSubject("");
      setBody("");
      return;
    }
    const t = templates.find((t) => t.id === templateId);
    if (t) {
      setSubject(replaceTemplateVariables(t.subject, vars));
      setBody(replaceTemplateVariables(t.body, vars));
    }
  };

  const handleSend = async () => {
    if (!candidate.email) {
      toast.error("Candidate has no email address");
      return;
    }
    if (!subject.trim() || !body.trim()) {
      toast.error("Subject and body are required");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/outreach/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId: candidate.id,
          candidateEmail: candidate.email,
          candidateName: candidate.full_name,
          templateId: selectedTemplateId === "__custom__" ? null : selectedTemplateId,
          subject: subject.trim(),
          htmlBody: body.trim(),
          organizationId: candidate.organization_id,
          sentBy: user.id,
        }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to send");

      toast.success(`Email sent to ${candidate.full_name || candidate.email}`);
      onOpenChange(false);
      onSent?.({
        id: crypto.randomUUID(),
        organization_id: candidate.organization_id,
        candidate_id: candidate.id,
        template_id: selectedTemplateId === "__custom__" ? null : selectedTemplateId,
        subject: subject.trim(),
        body: body.trim(),
        recipient_email: candidate.email,
        status: "sent",
        resend_message_id: result.messageId || null,
        sent_by: user.id,
        sent_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send email");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Send Email to {candidate.full_name || "Candidate"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Recipient */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">
              To
            </label>
            <Input
              value={candidate.email || "No email"}
              disabled
              className="h-9 text-muted-foreground"
            />
          </div>

          {/* Template selector */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">
              Template
            </label>
            <Select value={selectedTemplateId} onValueChange={handleTemplateChange}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Choose a template..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__custom__">Custom (blank)</SelectItem>
                {templates.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Subject */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">
              Subject
            </label>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject..."
              className="h-9"
            />
          </div>

          {/* Body */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">
              Body
            </label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={10}
              placeholder="Write your message..."
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleSend}
            disabled={sending || !candidate.email}
          >
            {sending ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="mr-1.5 h-3.5 w-3.5" />
                Send Email
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
