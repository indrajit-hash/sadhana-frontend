import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ApplyForm } from "./apply-form";

export const revalidate = 300;

interface ApplyPageProps {
  params: Promise<{ id: string }>;
}

async function getPublishedJR(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("job_requisitions")
    .select("id, jr_number, position_name_text")
    .eq("id", id)
    .eq("published_on_website", true)
    .single();
  return data;
}

export async function generateMetadata({ params }: ApplyPageProps): Promise<Metadata> {
  const { id } = await params;
  const jr = await getPublishedJR(id);
  if (!jr) return { title: "Position Not Found | Airful" };
  return {
    title: `Apply for ${jr.position_name_text} | Airful`,
    description: `Submit your application for the ${jr.position_name_text} position at Airful.`,
  };
}

export default async function ApplyPage({ params }: ApplyPageProps) {
  const { id } = await params;
  const jr = await getPublishedJR(id);

  if (!jr) {
    notFound();
  }

  return (
    <ApplyForm
      jr={{
        id: jr.id,
        jr_number: jr.jr_number ?? "",
        position_name_text: jr.position_name_text ?? "Open Position",
      }}
    />
  );
}
