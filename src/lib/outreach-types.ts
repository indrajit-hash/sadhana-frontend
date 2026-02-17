export interface EmailTemplate {
  id: string;
  organization_id: string;
  name: string;
  subject: string;
  body: string;
  category: "screening" | "rejection" | "interview" | "offer" | "follow_up" | "general";
  created_by: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface CandidateCommunication {
  id: string;
  organization_id: string;
  candidate_id: string;
  template_id: string | null;
  subject: string;
  body: string;
  recipient_email: string;
  status: "draft" | "sent" | "delivered" | "opened" | "bounced" | "failed";
  resend_message_id: string | null;
  sent_by: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields (from queries)
  candidate_name?: string;
  sender_name?: string;
}

export type OutreachStatus =
  | "not_contacted"
  | "email_sent"
  | "follow_up_sent"
  | "responded"
  | "no_response";

export const OUTREACH_STATUS_OPTIONS = [
  { value: "not_contacted", label: "Not Contacted" },
  { value: "email_sent", label: "Email Sent" },
  { value: "follow_up_sent", label: "Follow-up Sent" },
  { value: "responded", label: "Responded" },
  { value: "no_response", label: "No Response" },
] as const;

export const OUTREACH_STATUS_COLORS: Record<string, string> = {
  not_contacted: "bg-zinc-500/15 text-zinc-400 border-zinc-500/20",
  email_sent: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  follow_up_sent: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  responded: "bg-green-500/15 text-green-400 border-green-500/20",
  no_response: "bg-red-500/15 text-red-400 border-red-500/20",
};

export const TEMPLATE_CATEGORY_LABELS: Record<string, string> = {
  screening: "Screening",
  rejection: "Rejection",
  interview: "Interview",
  offer: "Offer",
  follow_up: "Follow-up",
  general: "General",
};

// Template variable categories for organized display
export const TEMPLATE_VARIABLE_CATEGORIES = {
  personal: "Personal",
  professional: "Professional",
  context: "Context",
  cnx: "Concentrix",
} as const;

export const TEMPLATE_VARIABLES = [
  // Personal
  { key: "candidate_name", description: "Full name", category: "personal" },
  { key: "first_name", description: "First name only", category: "personal" },
  { key: "email", description: "Email address", category: "personal" },
  { key: "phone", description: "Phone number", category: "personal" },
  { key: "city", description: "City of residence", category: "personal" },
  { key: "country", description: "Country of residence", category: "personal" },
  // Professional
  { key: "years_exp", description: "Years of experience", category: "professional" },
  { key: "current_ctc", description: "Current CTC (LPA)", category: "professional" },
  { key: "expected_ctc", description: "Expected CTC (LPA)", category: "professional" },
  { key: "notice_period", description: "Notice period (days)", category: "professional" },
  { key: "tech_stack", description: "Tech stack / skills", category: "professional" },
  { key: "qualification", description: "Highest qualification", category: "professional" },
  { key: "linkedin", description: "LinkedIn URL", category: "professional" },
  // Context
  { key: "position", description: "Position / JR name", category: "context" },
  { key: "company", description: "Client company name", category: "context" },
  { key: "recruiter_name", description: "Your name (sender)", category: "context" },
  { key: "jr_number", description: "JR number", category: "context" },
  // Concentrix-specific
  { key: "cnx_workday_link", description: "CNX Workday application link", category: "cnx" },
  { key: "cnx_requisition_id", description: "CNX Requisition ID", category: "cnx" },
  { key: "cnx_job_function", description: "CNX Job Function", category: "cnx" },
  { key: "cnx_comp_grade", description: "CNX Comp Grade", category: "cnx" },
] as const;

export type TemplateVariableKey = (typeof TEMPLATE_VARIABLES)[number]["key"];

export interface CommunicationEvent {
  id: string;
  communication_id: string;
  event_type: "sent" | "delivered" | "opened" | "clicked" | "bounced" | "failed" | "complained";
  metadata: Record<string, unknown>;
  occurred_at: string;
  created_at: string;
}

export interface OutreachStats {
  sentThisMonth: number;
  totalSent: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
}

export const COMM_STATUS_COLORS: Record<string, string> = {
  draft: "bg-zinc-500/15 text-zinc-400 border-zinc-500/20",
  sent: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  delivered: "bg-green-500/15 text-green-400 border-green-500/20",
  opened: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  bounced: "bg-red-500/15 text-red-400 border-red-500/20",
  failed: "bg-red-500/15 text-red-400 border-red-500/20",
};

export function replaceTemplateVariables(
  text: string,
  vars: Record<string, string>
): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key) => key in vars ? vars[key] : match);
}
