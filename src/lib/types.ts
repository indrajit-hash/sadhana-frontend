export interface Candidate {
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
  general_status: string | null;
  resume_url: string | null;
  resume_text: string | null;
  linkedin_url: string | null;
  github_id: string | null;
  source_name: string | null;
  suitable_for_jr: string | null;
  suitable_for_client: string | null;
  highest_qualification: string | null;
  previous_work_exp: string | null;
  about_self: string | null;
  languages_known: string | null;
  motivation_to_change: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export const CANDIDATE_COLUMNS =
  "id, full_name, first_name, email, phone, city_of_residence, country_of_residence, years_experience, current_ctc_lpa, expected_ctc_lpa, notice_period_days, tech_stack, general_status, resume_url, linkedin_url, github_id, source_name, suitable_for_jr, suitable_for_client, highest_qualification, previous_work_exp, about_self, languages_known, motivation_to_change, created_at, updated_at";

export interface JobRequisition {
  id: string;
  jr_number: string | null;
  position_name_text: string | null;
  min_years_exp: number | null;
  comp_range: string | null;
  num_open_positions: number | null;
  preferred_cities: string | null;
  preferred_countries: string | null;
  priority: number | null;
  engagement_type: string | null;
  mandatory_technologies: string | null;
  optional_technologies: string | null;
  jd_details: string | null;
  hiring_industry_type: string | null;
  naukri_post_status: string | null;
  linkedin_post_status: string | null;
  target_closure_date: string | null;
  share_with_partners: boolean | null;
  published_on_website: boolean | null;
  created_at: string | null;
  updated_at: string | null;
  // Joined fields
  client_name?: string | null;
  status_label?: string | null;
}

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
    "Passed pre screen",
    "Passed Screening",
    "Passed Pre Screening",
    "Failed pre screen",
    "Failed Pre Screening",
  ],
  testing: [
    "Coding assessment test sent",
    "Passed Coding Test",
    "Failed coding test",
    "Failed Coding Test",
    "Abandoned Coding Test",
    "Did not attempt coding test",
  ],
  interview: [
    "Invited to tech screen",
    "invited to tech screen",
    "Passed tech screen",
    "Failed tech screen",
    "Invited to culture screen",
    "Needs Invite to Culture Screen",
    "passed culture screen",
    "Failed cultural round",
    "Failed culture screen",
    "Invited for client initial interview",
    "Invited to client initial interview",
    "Invited to Initial Interview",
    "Passed Initial Interview",
    "Failed client initial interview",
    "Failed Initial Interview",
    "Invited for client final interview",
    "Needs invite to client final interview",
    "Passed client final interview",
    "Failed client final interview",
    "Failed Final Interview",
    "Failed client interview",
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
    "Not interested",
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
