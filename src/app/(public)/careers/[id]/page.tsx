import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { decodeHtmlEntities } from "@/lib/utils";
import { JRPublicDetail } from "./jr-public-detail";
import { JsonLd, jrJobPostingJsonLd, breadcrumbJsonLd } from "@/lib/jsonld";

export const revalidate = 300;

async function getPublishedJR(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("job_requisitions")
    .select("*")
    .eq("id", id)
    .eq("published_on_website", true)
    .single();
  return data;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const jr = await getPublishedJR(id);
  if (!jr) {
    return { title: "Position Not Found | Airful" };
  }

  const parts = [decodeHtmlEntities(jr.position_name_text || "Open Position")];
  if (jr.engagement_type) parts.push(jr.engagement_type);
  if (jr.preferred_cities) parts.push(jr.preferred_cities);

  const title = decodeHtmlEntities(jr.position_name_text || "Open Position");
  const description = `Apply for ${parts.join(" - ")} at Airful.`;
  return {
    title: `${title} | Careers | Airful`,
    description,
    alternates: { canonical: `/careers/${id}` },
    openGraph: { title, description, url: `/careers/${id}`, type: "article" },
  };
}

export default async function CareersDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const jr = await getPublishedJR(id);

  if (!jr) {
    notFound();
  }

  const positionName = jr.position_name_text || "Open Position";

  return (
    <>
      <JsonLd data={jrJobPostingJsonLd(jr)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: "https://airful.work" },
          { name: "Careers", url: "https://airful.work/careers" },
          { name: positionName, url: `https://airful.work/careers/${jr.id}` },
        ])}
      />
      <JRPublicDetail jr={jr} />
    </>
  );
}
