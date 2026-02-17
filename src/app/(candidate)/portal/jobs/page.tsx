import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { JobMatchesClient } from "./jobs-client";

export const dynamic = "force-dynamic";

function computeTagScore(
  candidateTechs: string[],
  jobTags: string[]
): number {
  if (candidateTechs.length === 0 || jobTags.length === 0) return 0;
  const candidateSet = new Set(
    candidateTechs.map((t) => t.toLowerCase().trim())
  );
  let matches = 0;
  for (const tag of jobTags) {
    if (candidateSet.has(tag.toLowerCase().trim())) matches++;
  }
  return Math.round(
    (matches / Math.max(candidateTechs.length, jobTags.length)) * 100
  );
}

export default async function JobMatchesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/portal/jobs");

  // Get candidate record + tech stack
  const { data: candidate } = await supabase
    .from("candidates")
    .select(
      "id, tech_stack, years_experience, city_of_residence, preferred_cities, ready_to_relocate"
    )
    .eq("user_id", user.id)
    .single();

  const candidateTechs = (candidate?.tech_stack || "")
    .split(/[,;]+/)
    .map((t: string) => t.trim())
    .filter(Boolean);

  // 1. Fetch published Airful JRs with match scores
  const { data: jrs } = await supabase
    .from("job_requisitions")
    .select(
      "id, jr_number, position_name_text, mandatory_technologies, optional_technologies, preferred_cities, preferred_countries, engagement_type, hiring_industry_type, min_years_exp, jd_details, published_on_website"
    )
    .eq("published_on_website", true)
    .order("updated_at", { ascending: false })
    .limit(50);

  // Get AI match scores for this candidate
  const matchScores: Record<
    string,
    {
      overall_score: number;
      strengths: string[];
      gaps: string[];
      reasoning: string;
    }
  > = {};
  if (candidate && jrs && jrs.length > 0) {
    const jrIds = jrs.map((jr) => jr.id);
    const { data: scores } = await supabase
      .from("ai_match_results")
      .select(
        "job_requisition_id, overall_score, strengths, gaps, reasoning"
      )
      .eq("candidate_id", candidate.id)
      .in("job_requisition_id", jrIds);

    for (const s of scores || []) {
      matchScores[s.job_requisition_id] = {
        overall_score: s.overall_score,
        strengths: s.strengths || [],
        gaps: s.gaps || [],
        reasoning: s.reasoning || "",
      };
    }
  }

  const airfulJobs = (jrs || []).map((jr) => ({
    type: "airful" as const,
    id: jr.id,
    title: jr.position_name_text || jr.jr_number || "Untitled",
    company: "Airful",
    location:
      jr.preferred_cities || jr.preferred_countries || "Not specified",
    technologies: [jr.mandatory_technologies, jr.optional_technologies]
      .filter(Boolean)
      .join(", "),
    engagement: jr.engagement_type,
    industry: jr.hiring_industry_type,
    min_exp: jr.min_years_exp,
    jd_snippet: jr.jd_details ? jr.jd_details.slice(0, 200) + "..." : null,
    match: matchScores[jr.id] || null,
    apply_url: `/careers/${jr.id}`,
  }));

  // 2. Fetch external jobs with tag matching
  const { data: extJobs } = await supabase
    .from("external_jobs")
    .select(
      "id, title, company, location, is_remote, tags, salary_min, salary_max, salary_currency, apply_url, posted_at, source"
    )
    .eq("is_active", true)
    .order("posted_at", { ascending: false })
    .limit(200);

  const externalJobs = (extJobs || []).map((job) => ({
    type: "external" as const,
    id: job.id,
    title: job.title,
    company: job.company,
    location: job.location || (job.is_remote ? "Remote" : "Not specified"),
    is_remote: job.is_remote,
    tags: job.tags || [],
    salary_min: job.salary_min,
    salary_max: job.salary_max,
    salary_currency: job.salary_currency,
    apply_url: job.apply_url,
    posted_at: job.posted_at,
    source: job.source,
    tag_score: computeTagScore(candidateTechs, job.tags || []),
  }));

  return (
    <JobMatchesClient
      airfulJobs={airfulJobs}
      externalJobs={externalJobs}
      hasCandidate={!!candidate}
      candidateTechs={candidateTechs}
    />
  );
}
