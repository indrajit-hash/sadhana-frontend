import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { JRPublicDetail } from "./jr-public-detail";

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

  const parts = [jr.position_name_text || "Open Position"];
  if (jr.engagement_type) parts.push(jr.engagement_type);
  if (jr.preferred_cities) parts.push(jr.preferred_cities);

  return {
    title: `${jr.position_name_text || "Open Position"} | Careers | Airful`,
    description: `Apply for ${parts.join(" - ")} at Airful.`,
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

  return <JRPublicDetail jr={jr} />;
}
