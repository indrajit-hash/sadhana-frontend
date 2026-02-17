import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { JobsClient } from "./jobs-client";
import { JsonLd, breadcrumbJsonLd } from "@/lib/jsonld";
import { EXTERNAL_JOB_LIST_COLUMNS } from "@/lib/external-job-types";
import type { ExternalJob } from "@/lib/external-job-types";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Tech Jobs | Airful",
  description:
    "Browse curated tech jobs from around the world. Remote opportunities, India-based roles, and more — aggregated from top job boards.",
  alternates: { canonical: "/jobs" },
  openGraph: {
    title: "Tech Jobs",
    description:
      "Browse curated tech jobs from around the world. Remote opportunities, India-based roles, and more.",
    url: "/jobs",
  },
};

function extractFilters(jobs: ExternalJob[]) {
  const sources = [...new Set(jobs.map((j) => j.source))].sort();
  const allTags = jobs.flatMap((j) => j.tags || []);
  const tagCounts: Record<string, number> = {};
  for (const t of allTags) tagCounts[t] = (tagCounts[t] || 0) + 1;
  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25)
    .map(([tag]) => tag);
  return { sources, topTags };
}

export default async function JobsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("external_jobs")
    .select(EXTERNAL_JOB_LIST_COLUMNS)
    .eq("is_active", true)
    .order("posted_at", { ascending: false, nullsFirst: false })
    .limit(500);

  const jobs = (data as ExternalJob[]) || [];
  const filters = extractFilters(jobs);
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: "https://airful.work" },
          { name: "Jobs", url: "https://airful.work/jobs" },
        ])}
      />
      <JobsClient jobs={jobs} availableFilters={filters} />
    </>
  );
}
