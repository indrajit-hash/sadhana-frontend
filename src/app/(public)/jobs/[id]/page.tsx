import type { Metadata } from "next";
import { notFound } from "next/navigation";
import sanitizeHtml from "sanitize-html";
import { createClient } from "@/lib/supabase/server";
import { JobDetail } from "./job-detail";
import { JsonLd, jobPostingJsonLd, breadcrumbJsonLd } from "@/lib/jsonld";
import type { ExternalJob } from "@/lib/external-job-types";

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "ul", "ol", "li",
    "h1", "h2", "h3", "h4", "h5", "h6",
    "strong", "b", "em", "i", "a",
    "div", "span", "hr",
  ],
  allowedAttributes: {
    a: ["href"],
  },
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", {
      target: "_blank",
      rel: "noopener noreferrer",
    }),
  },
};

export const revalidate = 300;

async function getExternalJob(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("external_jobs")
    .select("*")
    .eq("id", id)
    .eq("is_active", true)
    .single();
  return data as ExternalJob | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const job = await getExternalJob(id);
  if (!job) return { title: "Job Not Found | Airful" };

  const title = `${job.title}${job.company ? ` at ${job.company}` : ""}`;
  const description =
    job.description_plain?.slice(0, 160) ||
    `View this ${job.title} opportunity on Airful.`;
  return {
    title: `${title} | Jobs | Airful`,
    description,
    alternates: { canonical: `/jobs/${id}` },
    openGraph: { title, description, url: `/jobs/${id}`, type: "article" },
  };
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const job = await getExternalJob(id);
  if (!job) notFound();

  const descriptionHtml = job.description
    ? sanitizeHtml(job.description, SANITIZE_OPTIONS)
    : null;

  return (
    <>
      <JsonLd data={jobPostingJsonLd(job)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: "https://airful.work" },
          { name: "Jobs", url: "https://airful.work/jobs" },
          { name: job.title, url: `https://airful.work/jobs/${job.id}` },
        ])}
      />
      <JobDetail job={job} descriptionHtml={descriptionHtml} />
    </>
  );
}
