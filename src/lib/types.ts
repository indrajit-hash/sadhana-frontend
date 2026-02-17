export interface Candidate {
  id: string;
  organization_id: string;
  // Personal Info
  full_name: string | null;
  first_name: string | null;
  email: string | null;
  phone: string | null;
  dob: string | null;
  pan_number: string | null;
  country_of_residence: string | null;
  city_of_residence: string | null;
  ready_to_relocate: boolean | null;
  preferred_cities: string | null;
  work_permit_usa: boolean | null;
  // Professional
  years_experience: number | null;
  current_ctc_lpa: number | null;
  expected_ctc_lpa: number | null;
  current_ctc_usd: number | null;
  hourly_rate_usd: number | null;
  notice_period_days: number | null;
  shift_timings: string | null;
  highest_qualification: string | null;
  educational_qualification: string | null;
  career_gap_check: string | null;
  career_gap_reason: string | null;
  service_product_exp_check: string | null;
  // Experience & Skills
  previous_work_exp: string | null;
  tech_stack: string | null;
  resume_url: string | null;
  linkedin_url: string | null;
  github_id: string | null;
  work_samples_url: string | null;
  primary_os: string | null;
  languages_known: string | null;
  about_self: string | null;
  motivation_to_change: string | null;
  // Interview & Assessment
  general_interview_score: string | null;
  jr_specific_interview_score: string | null;
  interview_recording_url: string | null;
  culture_screen_recording: string | null;
  // Pipeline & Sourcing
  general_status: string | null;
  gt_status: string | null;
  source_id: string | null;
  source_name: string | null;
  sourcer_id: string | null;
  sourcing_credit: string | null;
  poc_credit: string | null;
  suitable_for_jr: string | null;
  suitable_for_client: string | null;
  end_user_client: string | null;
  client_poc: string | null;
  position_name: string | null;
  interviewers: string | null;
  jr_status: string | null;
  next_action_on: string | null;
  outreach_status: string | null;
  // Concentrix-specific
  cnx_comp_grade: string | null;
  cnx_requisition_id: string | null;
  cnx_recruiter: string | null;
  cnx_pseudo_client: string | null;
  cnx_job_function: string | null;
  cnx_form_screenshots: string | null;
  cnx_workday_link: string | null;
  cnx_amcat_screenshot: string | null;
  cnx_sourcing_status: string | null;
  // Notes & Updates
  af_realtime_updates: string | null;
  client_realtime_feedback: string | null;
  gt_comments: string | null;
  cogent_realtime_updates: string | null;
  sourcer_notes: string | null;
  airful_notes: string | null;
  skyline_screening_notes: string | null;
  comments: string | null;
  // Financial & Closure
  date_of_joining: string | null;
  final_joining_ctc: number | null;
  closure_date: string | null;
  revenue_per_candidate: number | null;
  est_revenue_per_candidate: number | null;
  est_total_revenue: number | null;
  // Links
  offer_letter_url: string | null;
  whatsapp_link: string | null;
  // Metadata
  created_by_name: string | null;
  modified_by_name: string | null;
  created_at: string | null;
  updated_at: string | null;
  source_created_at: string | null;
  source_modified_at: string | null;
  resume_text: string | null;
}

export const CANDIDATE_COLUMNS =
  "id, full_name, first_name, email, phone, city_of_residence, country_of_residence, years_experience, current_ctc_lpa, expected_ctc_lpa, notice_period_days, tech_stack, general_status, resume_url, linkedin_url, github_id, source_name, sourcer_id, suitable_for_jr, suitable_for_client, highest_qualification, previous_work_exp, about_self, languages_known, motivation_to_change, created_by_name, created_at, updated_at";

export interface JobRequisition {
  id: string;
  organization_id: string;
  jr_number: string | null;
  position_name_text: string | null;
  status_id: string | null;
  client_id: string | null;
  end_user_client_id: string | null;
  position_name_id: string | null;
  jr_lead_id: string | null;
  min_years_exp: number | null;
  comp_range: string | null;
  num_open_positions: number | null;
  preferred_cities: string | null;
  preferred_countries: string | null;
  priority: number | null;
  engagement_type: string | null;
  nature_of_work: string | null;
  mandatory_technologies: string | null;
  optional_technologies: string | null;
  mandatory_skills: string | null;
  jd_details: string | null;
  search_strategy: string | null;
  hiring_industry_type: string | null;
  jr_journal: string | null;
  // Concentrix-specific fields
  cnx_requisition_id: string | null;
  cnx_comp_grade: string | null;
  cnx_job_function: string | null;
  cnx_process: string | null;
  cnx_vertical: string | null;
  cnx_entity: string | null;
  cnx_workday_link: string | null;
  cnx_amcat_link: string | null;
  cnx_recruiter_id: string | null;
  // Financial
  revenue_impact: number | null;
  est_revenue_per_candidate: number | null;
  est_total_revenue: number | null;
  // Posting status
  naukri_post_status: string | null;
  naukri_post_link: string | null;
  linkedin_post_status: string | null;
  linkedin_post_link: string | null;
  foundit_post_status: string | null;
  foundit_post_link: string | null;
  share_with_partners: boolean | null;
  published_on_website: boolean | null;
  match_weights: Record<string, number> | null;
  // Dates
  target_closure_date: string | null;
  actual_closure_date: string | null;
  created_by_name: string | null;
  created_at: string | null;
  updated_at: string | null;
  // Joined fields (from list queries with joins)
  client_name?: string | null;
  status_label?: string | null;
}

export interface LookupOption {
  value: string;
  label: string;
}

export interface JRLookupData {
  statuses: LookupOption[];
  clients: LookupOption[];
  endUserClients: LookupOption[];
  teamMembers: LookupOption[];
  cnxRecruiters: LookupOption[];
}

export interface Comment {
  id: string;
  organization_id: string;
  entity_type: "candidate" | "job_requisition";
  entity_id: string;
  body: string;
  author_id: string;
  created_at: string;
  updated_at: string;
  author?: { full_name: string | null; email: string | null } | null;
}

export interface AppNotification {
  id: string;
  organization_id: string;
  recipient_id: string;
  type: "comment";
  entity_type: "candidate" | "job_requisition";
  entity_id: string;
  comment_id: string | null;
  actor_id: string;
  read: boolean;
  created_at: string;
  actor?: { full_name: string | null; email: string | null } | null;
  entity_name?: string;
}

export interface CnxRecruiter {
  id: string;
  organization_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: "active" | "archived";
  created_at: string;
  updated_at: string;
}

export interface CandidateLookupData {
  teamMembers: LookupOption[];
  jobRequisitions: LookupOption[];
}

// Interview module
export type InterviewType = 'general_screening' | 'technical' | 'client' | 'culture_screen';

export interface Interview {
  id: string;
  organization_id: string;
  candidate_id: string;
  job_requisition_id: string | null;
  interview_type: InterviewType;
  interview_date: string | null;
  date_raw: string | null;
  interviewer_id: string | null;
  interviewer_name: string | null;
  attitude_score: number | null;
  comms_score: number | null;
  technical_score: number | null;
  notice_period_check: string | null;
  salary_range_check: string | null;
  job_offer_in_hand: string | null;
  doj_if_offer: string | null;
  reason_for_change: string | null;
  qualitative_feedback: string | null;
  jr_qualification_notes: string | null;
  recording_url: string | null;
  created_at: string;
  updated_at: string;
}

export const INTERVIEW_TYPE_LABELS: Record<InterviewType, string> = {
  general_screening: 'General Screening',
  technical: 'Technical',
  client: 'Client',
  culture_screen: 'Culture Screen',
};

export const INTERVIEW_TYPE_COLORS: Record<InterviewType, string> = {
  general_screening: 'bg-blue-500/15 text-blue-400 border-blue-500/20',
  technical: 'bg-purple-500/15 text-purple-400 border-purple-500/20',
  client: 'bg-amber-500/15 text-amber-400 border-amber-500/20',
  culture_screen: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/20',
};

export const JR_COLUMNS =
  "id, jr_number, position_name_text, min_years_exp, comp_range, num_open_positions, preferred_cities, preferred_countries, priority, engagement_type, mandatory_technologies, optional_technologies, jd_details, hiring_industry_type, naukri_post_status, linkedin_post_status, target_closure_date, share_with_partners, published_on_website, created_at, updated_at";

export interface Technology {
  id: string;
  name: string;
  category: string | null;
}

// Pipeline stage groupings for the UI
export const PIPELINE_STAGES = {
  new: ["New"],
  screening: [
    "Under Pre Screening",
    "Passed Pre Screening",
    "Failed Pre Screening",
  ],
  testing: [
    "Coding assessment test sent",
    "Passed Coding Test",
    "Failed Coding Test",
    "Abandoned Coding Test",
    "Did not attempt coding test",
  ],
  interview: [
    "Invited to tech screen",
    "Passed tech screen",
    "Failed tech screen",
    "Invited to culture screen",
    "Needs Invite to Culture Screen",
    "passed culture screen",
    "Failed cultural round",
    "Failed culture screen",
    "Invited to client initial interview",
    "Invited to Initial Interview",
    "Passed Initial Interview",
    "Failed Initial Interview",
    "Invited for client final interview",
    "Needs invite to client final interview",
    "Passed client final interview",
    "Failed client final interview",
    "Failed Final Interview",
    "Failed client interview",
    "Sent to Client",
  ],
  offer: [
    "Offer Letter released",
    "Notice Period",
    "Serving Notice period",
    "Ready for Onboarding",
  ],
  closed: [
    "Onboarded",
    "Successfully Onboarded",
    "Drop out post offer",
    "Drop out in final interview",
    "Withdrew Application",
    "Got another offer",
  ],
  rejected: [
    "Blacklisted",
    "Archive",
    "Not Interested",
    "Non Responsive",
    "No response",
    "DND Call",
    "Duplicate candidate",
    "Over budget",
  ],
} as const;

export type PipelineStage = keyof typeof PIPELINE_STAGES;

export function getStageName(stage: PipelineStage): string {
  const names: Record<PipelineStage, string> = {
    new: "New",
    screening: "Screening",
    testing: "Testing",
    interview: "Interview",
    offer: "Offer",
    closed: "Closed",
    rejected: "Rejected",
  };
  return names[stage];
}

export function getStageForStatus(status: string | null): PipelineStage {
  if (!status) return "new";
  for (const [stage, statuses] of Object.entries(PIPELINE_STAGES)) {
    if ((statuses as readonly string[]).includes(status)) return stage as PipelineStage;
  }
  return "new";
}

export interface SavedCandidateList {
  id: string;
  organization_id: string;
  created_by: string;
  name: string;
  filters: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}
