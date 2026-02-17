import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { CareersClient } from "./careers-client";
import { JsonLd, breadcrumbJsonLd } from "@/lib/jsonld";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Careers | Airful",
  description:
    "Browse open positions at Airful. Find your next opportunity in tech, engineering, and more.",
  alternates: { canonical: "/careers" },
  openGraph: {
    title: "Careers at Airful",
    description:
      "Browse open positions at Airful. Find your next opportunity in tech, engineering, and more.",
    url: "/careers",
  },
};

async function getPublishedJRs() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("job_requisitions")
    .select(
      "id, jr_number, position_name_text, min_years_exp, comp_range, num_open_positions, preferred_cities, preferred_countries, engagement_type, mandatory_technologies, optional_technologies, jd_details, hiring_industry_type, created_at"
    )
    .eq("published_on_website", true)
    .order("created_at", { ascending: false });
  return data || [];
}

export default async function CareersPage() {
  const jobs = await getPublishedJRs();
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: "https://airful.work" },
          { name: "Careers", url: "https://airful.work/careers" },
        ])}
      />
      <CareersClient jobs={jobs} />
    </>
  );
}
