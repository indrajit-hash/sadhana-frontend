import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { caseStudies } from "@/data/case-studies";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://airful.work";
  const supabase = await createClient();

  // Static pages (fixed date so sitemap doesn't churn on every build)
  const staticPages: MetadataRoute.Sitemap = [
    { url: baseUrl, changeFrequency: "monthly", priority: 1 },
    { url: `${baseUrl}/about`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/careers`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/case-studies`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/jobs`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];

  // Case study detail pages
  const caseStudyPages: MetadataRoute.Sitemap = caseStudies.map((cs) => ({
    url: `${baseUrl}/case-studies/${cs.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  // Dynamic career pages (internal JRs)
  const { data: jobs } = await supabase
    .from("job_requisitions")
    .select("id, updated_at")
    .eq("published_on_website", true);

  const jobPages: MetadataRoute.Sitemap = (jobs || []).map((job) => ({
    url: `${baseUrl}/careers/${job.id}`,
    lastModified: job.updated_at ? new Date(job.updated_at) : undefined,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  // Dynamic external job pages (increased from 200 → 1000)
  const { data: externalJobs } = await supabase
    .from("external_jobs")
    .select("id, updated_at")
    .eq("is_active", true)
    .order("posted_at", { ascending: false })
    .limit(1000);

  const externalJobPages: MetadataRoute.Sitemap = (externalJobs || []).map((job) => ({
    url: `${baseUrl}/jobs/${job.id}`,
    lastModified: job.updated_at ? new Date(job.updated_at) : undefined,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [...staticPages, ...caseStudyPages, ...jobPages, ...externalJobPages];
}
