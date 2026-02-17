import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface NormalizedJob {
  source: string;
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
  tags: string[];
  category: string | null;
  experience_level: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  apply_url: string | null;
  posted_at: string | null;
  expires_at: string | null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|h[1-6])>/gi, "\n\n")
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n /g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function expiresAt(dateStr: string | null, days: number): string | null {
  if (!dateStr) return null;
  try {
    return new Date(new Date(dateStr).getTime() + days * 86400000).toISOString();
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Source: RemoteOK
// ---------------------------------------------------------------------------

async function fetchRemoteOK(): Promise<NormalizedJob[]> {
  const res = await fetch("https://remoteok.com/api", {
    headers: { "User-Agent": "Airful/1.0 (jobs@airful.work)" },
  });
  if (!res.ok) throw new Error(`RemoteOK ${res.status}`);
  const data = await res.json();
  // First element is metadata — skip it
  const jobs = Array.isArray(data) ? data.slice(1) : [];

  return jobs
    .filter((j: Record<string, unknown>) => j.position && j.id)
    .map((j: Record<string, unknown>) => ({
      source: "remoteok",
      source_id: String(j.id),
      source_url: (j.url as string) || `https://remoteok.com/remote-jobs/${j.slug}`,
      title: (j.position as string) || "Untitled",
      company: (j.company as string) || null,
      company_logo_url: (j.company_logo as string) || null,
      description: (j.description as string) || null,
      description_plain: j.description ? stripHtml(j.description as string) : null,
      location: (j.location as string) || "Remote",
      is_remote: true,
      job_type: "Full-time",
      tags: Array.isArray(j.tags)
        ? (j.tags as string[]).map((t) => t.toLowerCase())
        : [],
      category: null,
      experience_level: null,
      salary_min: j.salary_min ? Number(j.salary_min) : null,
      salary_max: j.salary_max ? Number(j.salary_max) : null,
      salary_currency: "USD",
      apply_url: (j.apply_url as string) || (j.url as string) || null,
      posted_at: (j.date as string) || null,
      expires_at: expiresAt(j.date as string, 60),
    }));
}

// ---------------------------------------------------------------------------
// Source: Jobicy
// ---------------------------------------------------------------------------

async function fetchJobicy(): Promise<NormalizedJob[]> {
  const res = await fetch(
    "https://jobicy.com/api/v2/remote-jobs?count=50"
  );
  if (!res.ok) throw new Error(`Jobicy ${res.status}`);
  const data = await res.json();
  const jobs = data.jobs || [];

  return jobs.map((j: Record<string, unknown>) => ({
    source: "jobicy",
    source_id: String(j.id),
    source_url: (j.url as string) || null,
    title: (j.jobTitle as string) || "Untitled",
    company: (j.companyName as string) || null,
    company_logo_url: (j.companyLogo as string) || null,
    description: (j.jobDescription as string) || null,
    description_plain:
      (j.jobExcerpt as string) ||
      (j.jobDescription ? stripHtml(j.jobDescription as string) : null),
    location: (j.jobGeo as string) || "Remote",
    is_remote: true,
    job_type: (j.jobType as string) || null,
    tags: j.jobCategory ? [(j.jobCategory as string).toLowerCase()] : [],
    category: (j.jobCategory as string) || null,
    experience_level: (j.jobLevel as string) || null,
    salary_min: j.salaryMin ? Number(j.salaryMin) : null,
    salary_max: j.salaryMax ? Number(j.salaryMax) : null,
    salary_currency: (j.salaryCurrency as string) || "USD",
    apply_url: (j.url as string) || null,
    posted_at: (j.pubDate as string) || null,
    expires_at: expiresAt(j.pubDate as string, 60),
  }));
}

// ---------------------------------------------------------------------------
// Source: Arbeitnow
// ---------------------------------------------------------------------------

async function fetchArbeitnow(): Promise<NormalizedJob[]> {
  const res = await fetch("https://www.arbeitnow.com/api/job-board-api");
  if (!res.ok) throw new Error(`Arbeitnow ${res.status}`);
  const data = await res.json();
  const jobs = data.data || [];

  return jobs
    .filter((j: Record<string, unknown>) => j.remote === true)
    .map((j: Record<string, unknown>) => ({
      source: "arbeitnow",
      source_id: String(j.slug || j.title || Math.random()),
      source_url: (j.url as string) || null,
      title: (j.title as string) || "Untitled",
      company: (j.company_name as string) || null,
      company_logo_url: null,
      description: (j.description as string) || null,
      description_plain: j.description
        ? stripHtml(j.description as string)
        : null,
      location: (j.location as string) || "Remote",
      is_remote: true,
      job_type: null,
      tags: Array.isArray(j.tags)
        ? (j.tags as string[]).map((t) => t.toLowerCase())
        : [],
      category: null,
      experience_level: null,
      salary_min: null,
      salary_max: null,
      salary_currency: null,
      apply_url: (j.url as string) || null,
      posted_at: j.created_at
        ? new Date(Number(j.created_at) * 1000).toISOString()
        : null,
      expires_at: null,
    }));
}

// ---------------------------------------------------------------------------
// Source: Remotive
// ---------------------------------------------------------------------------

const JOB_TYPE_MAP: Record<string, string> = {
  full_time: "Full-time",
  contract: "Contract",
  part_time: "Part-time",
  freelance: "Freelance",
  internship: "Internship",
  other: "Other",
};

function parseSalaryRange(salary: string | null): { min: number | null; max: number | null } {
  if (!salary) return { min: null, max: null };
  const nums = salary.match(/[\d,]+/g);
  if (!nums) return { min: null, max: null };
  const parsed = nums.map((n) => parseInt(n.replace(/,/g, ""), 10)).filter((n) => n > 0);
  if (parsed.length >= 2) return { min: parsed[0], max: parsed[1] };
  if (parsed.length === 1) return { min: parsed[0], max: null };
  return { min: null, max: null };
}

async function fetchRemotive(): Promise<NormalizedJob[]> {
  const res = await fetch("https://remotive.com/api/remote-jobs?limit=100");
  if (!res.ok) throw new Error(`Remotive ${res.status}`);
  const data = await res.json();
  const jobs = data.jobs || [];

  return jobs
    .filter((j: Record<string, unknown>) => j.title && j.id)
    .map((j: Record<string, unknown>) => {
      const sal = parseSalaryRange(j.salary as string | null);
      return {
        source: "remotive",
        source_id: String(j.id),
        source_url: (j.url as string) || null,
        title: (j.title as string) || "Untitled",
        company: (j.company_name as string) || null,
        company_logo_url: (j.company_logo as string) || null,
        description: (j.description as string) || null,
        description_plain: j.description ? stripHtml(j.description as string) : null,
        location: (j.candidate_required_location as string) || "Worldwide",
        is_remote: true,
        job_type: JOB_TYPE_MAP[(j.job_type as string) || ""] || (j.job_type as string) || null,
        tags: j.category ? [(j.category as string).toLowerCase()] : [],
        category: (j.category as string) || null,
        experience_level: null,
        salary_min: sal.min,
        salary_max: sal.max,
        salary_currency: "USD",
        apply_url: (j.url as string) || null,
        posted_at: (j.publication_date as string) || null,
        expires_at: expiresAt(j.publication_date as string, 60),
      };
    });
}

// ---------------------------------------------------------------------------
// Source: Himalayas
// ---------------------------------------------------------------------------

async function fetchHimalayas(): Promise<NormalizedJob[]> {
  const res = await fetch("https://himalayas.app/jobs/api?limit=50");
  if (!res.ok) throw new Error(`Himalayas ${res.status}`);
  const data = await res.json();
  const jobs = Array.isArray(data) ? data : data.jobs || [];

  return jobs
    .filter((j: Record<string, unknown>) => j.title && j.id)
    .map((j: Record<string, unknown>) => {
      const categories = Array.isArray(j.categories) ? (j.categories as string[]) : [];
      const locations = Array.isArray(j.locationRestrictions)
        ? (j.locationRestrictions as string[])
        : [];
      return {
        source: "himalayas",
        source_id: String(j.id),
        source_url: (j.applicationLink as string) || null,
        title: (j.title as string) || "Untitled",
        company: (j.companyName as string) || null,
        company_logo_url: (j.companyLogo as string) || null,
        description: (j.description as string) || null,
        description_plain: j.description ? stripHtml(j.description as string) : null,
        location: locations.length > 0 ? locations.join(", ") : "Worldwide",
        is_remote: true,
        job_type: (j.employmentType as string) || null,
        tags: categories.map((c) => c.toLowerCase()),
        category: categories[0] || null,
        experience_level: null,
        salary_min: j.minSalary ? Number(j.minSalary) : null,
        salary_max: j.maxSalary ? Number(j.maxSalary) : null,
        salary_currency: (j.currency as string) || "USD",
        apply_url: (j.applicationLink as string) || null,
        posted_at: (j.pubDate as string) || null,
        expires_at: expiresAt(j.pubDate as string, 60),
      };
    });
}

// ---------------------------------------------------------------------------
// Source: HN Who's Hiring
// ---------------------------------------------------------------------------

const TECH_KEYWORDS = [
  "python", "javascript", "typescript", "react", "node", "java", "go",
  "rust", "ruby", "rails", "django", "flask", "aws", "gcp", "azure",
  "kubernetes", "docker", "postgres", "mysql", "redis", "graphql",
  "nextjs", "vue", "angular", "swift", "kotlin", "scala", "elixir",
  "terraform", "c++", "c#", ".net", "php", "laravel",
];

interface HNParsed {
  company: string | null;
  title: string | null;
  location: string | null;
  isRemote: boolean;
  tags: string[];
  applyUrl: string | null;
}

function parseHNComment(html: string): HNParsed {
  const text = stripHtml(html);
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const firstLine = lines[0] || "";
  const parts = firstLine.split("|").map((p) => p.trim());

  let company: string | null = null;
  let title: string | null = null;
  let location: string | null = null;
  let isRemote = false;

  if (parts.length >= 2) {
    company = parts[0] || null;
    for (const part of parts.slice(1)) {
      const lower = part.toLowerCase();
      if (lower.includes("remote")) isRemote = true;
      if (
        lower.includes("engineer") ||
        lower.includes("developer") ||
        lower.includes("designer") ||
        lower.includes("manager") ||
        lower.includes("lead") ||
        lower.includes("architect")
      ) {
        title = part;
      } else if (
        !location &&
        !lower.includes("visa") &&
        !lower.includes("onsite") &&
        !lower.includes("hybrid") &&
        !lower.includes("remote")
      ) {
        location = part;
      }
    }
  }

  if (!title && company) title = `${company} — Open Position`;
  if (!isRemote && text.toLowerCase().includes("remote")) isRemote = true;

  let applyUrl: string | null = null;
  const urlMatch = text.match(/https?:\/\/[^\s<>"]+/i);
  if (urlMatch) applyUrl = urlMatch[0];

  const lowerText = text.toLowerCase();
  const tags = TECH_KEYWORDS.filter((kw) => lowerText.includes(kw));

  return { company, title, location, isRemote, tags, applyUrl };
}

async function fetchHNWhoIsHiring(): Promise<NormalizedJob[]> {
  // Step 1: Find the latest "Who is hiring?" story
  const searchRes = await fetch(
    "https://hn.algolia.com/api/v1/search?query=%22Who%20is%20hiring%22&tags=story&hitsPerPage=1"
  );
  if (!searchRes.ok) throw new Error(`HN search ${searchRes.status}`);
  const searchData = await searchRes.json();
  const story = searchData.hits?.[0];
  if (!story) return [];

  // Step 2: Fetch comments for that story
  const commentsRes = await fetch(
    `https://hn.algolia.com/api/v1/search?tags=comment,story_${story.objectID}&hitsPerPage=200`
  );
  if (!commentsRes.ok) throw new Error(`HN comments ${commentsRes.status}`);
  const commentsData = await commentsRes.json();
  const comments = commentsData.hits || [];

  return comments
    .filter(
      (c: Record<string, unknown>) =>
        c.comment_text && (c.comment_text as string).length > 50
    )
    .map((c: Record<string, unknown>) => {
      const parsed = parseHNComment(c.comment_text as string);
      return {
        source: "hn_whoishiring",
        source_id: String(c.objectID),
        source_url: `https://news.ycombinator.com/item?id=${c.objectID}`,
        title: parsed.title || "HN Job Posting",
        company: parsed.company || null,
        company_logo_url: null,
        description: c.comment_text as string,
        description_plain: stripHtml(c.comment_text as string),
        location: parsed.location || null,
        is_remote: parsed.isRemote,
        job_type: "Full-time",
        tags: parsed.tags,
        category: null,
        experience_level: null,
        salary_min: null,
        salary_max: null,
        salary_currency: null,
        apply_url:
          parsed.applyUrl ||
          `https://news.ycombinator.com/item?id=${c.objectID}`,
        posted_at: (c.created_at as string) || null,
        expires_at: expiresAt(c.created_at as string, 30),
      };
    });
}

// ---------------------------------------------------------------------------
// Main handler
// ---------------------------------------------------------------------------

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const errors: string[] = [];

  // Expire old jobs
  const { error: rpcError } = await supabase.rpc("expire_old_external_jobs");
  if (rpcError) errors.push(`expire: ${rpcError.message}`);

  // Fetch all sources in parallel
  const sourceNames = ["remoteok", "jobicy", "arbeitnow", "remotive", "himalayas", "hn_whoishiring"];
  const results = await Promise.allSettled([
    fetchRemoteOK(),
    fetchJobicy(),
    fetchArbeitnow(),
    fetchRemotive(),
    fetchHimalayas(),
    fetchHNWhoIsHiring(),
  ]);

  const allJobs: NormalizedJob[] = [];
  for (const [i, result] of results.entries()) {
    if (result.status === "fulfilled") {
      allJobs.push(...result.value);
    } else {
      errors.push(`${sourceNames[i]}: ${result.reason?.message || "Unknown"}`);
    }
  }

  // Upsert in batches
  let upserted = 0;
  const batchSize = 50;
  for (let i = 0; i < allJobs.length; i += batchSize) {
    const batch = allJobs.slice(i, i + batchSize);
    const { error } = await supabase
      .from("external_jobs")
      .upsert(batch, { onConflict: "source,source_id", ignoreDuplicates: false });
    if (error) {
      errors.push(`upsert batch ${i}: ${error.message}`);
    } else {
      upserted += batch.length;
    }
  }

  return NextResponse.json({
    success: errors.length === 0,
    fetched: allJobs.length,
    upserted,
    errors,
    timestamp: new Date().toISOString(),
  });
}
