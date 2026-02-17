import type { Metadata } from "next";
import Hero from "@/components/public/sections/hero";
import ServicesOverview from "@/components/public/sections/services-overview";
import ProcessSection from "@/components/public/sections/process-section";
import StatsSection from "@/components/public/sections/stats-section";
import CTASection from "@/components/public/sections/cta-section";
import { JsonLd, faqJsonLd } from "@/lib/jsonld";

export const metadata: Metadata = {
  title: "Airful | Staff Augmentation & Recruitment",
  description:
    "Airful helps businesses find exceptional talent through staff augmentation, contract hiring, and executive search services.",
  alternates: { canonical: "/" },
};

const HOME_FAQ = [
  {
    q: "What services does Airful offer?",
    a: "Airful provides staff augmentation, contract hiring, and executive search services. We help businesses scale their teams with pre-screened technical talent across 383+ technologies.",
  },
  {
    q: "How does Airful's recruitment process work?",
    a: "Our 4-step process: (1) Understand your requirements, (2) Source from our 26,000+ candidate database using AI-powered matching, (3) Screen through technical assessments and interviews, (4) Place the right talent in your team.",
  },
  {
    q: "How quickly can Airful fill positions?",
    a: "For staff augmentation roles, our average time-to-fill is 2-4 weeks. Executive search engagements typically take 6-10 weeks depending on seniority and specialization.",
  },
  {
    q: "What industries does Airful serve?",
    a: "Airful serves FinTech, SaaS, Enterprise IT, and emerging tech sectors. Our recruiters have deep domain expertise in payments, cloud infrastructure, AI/ML, and full-stack development.",
  },
  {
    q: "How many candidates does Airful have?",
    a: "Airful maintains a database of over 26,000 pre-screened professionals across 383+ technologies, enabling rapid matching for roles from junior engineers to VP-level leadership.",
  },
];

export default function HomePage() {
  return (
    <>
      <JsonLd data={faqJsonLd(HOME_FAQ)} />
      <Hero />
      <ServicesOverview />
      <ProcessSection />
      <StatsSection />
      <CTASection />
    </>
  );
}
