import type { Metadata } from "next";
import Hero from "@/components/public/sections/hero";
import ServicesOverview from "@/components/public/sections/services-overview";
import ProcessSection from "@/components/public/sections/process-section";
import StatsSection from "@/components/public/sections/stats-section";
import CTASection from "@/components/public/sections/cta-section";

export const metadata: Metadata = {
  title: "Airful | Staff Augmentation & Recruitment",
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <ServicesOverview />
      <ProcessSection />
      <StatsSection />
      <CTASection />
    </>
  );
}
