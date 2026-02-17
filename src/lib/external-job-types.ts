export interface ExternalJob {
  id: string;
  source: "remoteok" | "jobicy" | "arbeitnow" | "remotive" | "himalayas" | "hn_whoishiring";
  source_id: string;
  source_url: string | null;
  title: string;
  company: string | null;
  company_logo_url: string | null;
  description: string | null;
  description_plain: string | null;
  location: string | null;
  is_remote: boolean;
  job_type: string | null;
  tags: string[] | null;
  category: string | null;
  experience_level: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  apply_url: string | null;
  posted_at: string | null;
  scraped_at: string;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const EXTERNAL_JOB_LIST_COLUMNS =
  "id, source, title, company, company_logo_url, description_plain, location, is_remote, job_type, tags, category, experience_level, salary_min, salary_max, salary_currency, apply_url, posted_at, scraped_at";

export const SOURCE_LABELS: Record<ExternalJob["source"], string> = {
  remoteok: "RemoteOK",
  jobicy: "Jobicy",
  arbeitnow: "Arbeitnow",
  remotive: "Remotive",
  himalayas: "Himalayas",
  hn_whoishiring: "HN Who's Hiring",
};
