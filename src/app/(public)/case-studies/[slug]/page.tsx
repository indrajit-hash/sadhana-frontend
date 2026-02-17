import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { PubContainer } from "@/components/public/ui/pub-container";
import { PubBadge } from "@/components/public/ui/pub-badge";
import { PubLinkButton } from "@/components/public/ui/pub-button";
import { JsonLd, articleJsonLd, breadcrumbJsonLd } from "@/lib/jsonld";
import { caseStudies } from "@/data/case-studies";

function findCaseStudy(slug: string) {
  return caseStudies.find((cs) => cs.slug === slug) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cs = findCaseStudy(slug);

  if (!cs) {
    return { title: "Case Study Not Found | Airful" };
  }

  const url = `/case-studies/${slug}`;
  return {
    title: `${cs.title} | Case Studies | Airful`,
    description: cs.challenge,
    alternates: { canonical: url },
    openGraph: { title: cs.title, description: cs.challenge, url, type: "article" },
  };
}

export function generateStaticParams() {
  return caseStudies.map((cs) => ({ slug: cs.slug }));
}

export default async function CaseStudyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cs = findCaseStudy(slug);

  if (!cs) {
    notFound();
  }

  const csUrl = `https://airful.work/case-studies/${slug}`;

  return (
    <>
      <JsonLd
        data={articleJsonLd({
          title: cs.title,
          description: cs.challenge,
          url: csUrl,
        })}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: "https://airful.work" },
          { name: "Case Studies", url: "https://airful.work/case-studies" },
          { name: cs.title, url: csUrl },
        ])}
      />
      <section className="py-24 lg:py-32">
      <PubContainer size="md">
        {/* Header */}
        <div data-lux-reveal>
          <PubBadge variant="outline">{cs.industry}</PubBadge>

          <h1 className="mt-6 text-3xl sm:text-4xl md:text-5xl font-bold leading-tight tracking-tight">
            {cs.title}
          </h1>

          <p className="mt-3 text-sm" style={{ color: "var(--pub-fg-subtle)" }}>
            Client: {cs.client}
          </p>
        </div>

        {/* The Challenge */}
        <div
          className="lux-surface rounded-2xl p-8 lg:p-10 mt-12"
          data-lux-reveal
        >
          <h2 className="text-xl font-semibold mb-4" style={{ color: "var(--pub-fg)" }}>
            The Challenge
          </h2>
          <p className="leading-relaxed" style={{ color: "var(--pub-fg-muted)" }}>{cs.challenge}</p>
        </div>

        {/* Our Solution */}
        <div
          className="lux-surface rounded-2xl p-8 lg:p-10 mt-6"
          data-lux-reveal
        >
          <h2 className="text-xl font-semibold mb-4" style={{ color: "var(--pub-fg)" }}>
            Our Solution
          </h2>
          <p className="leading-relaxed" style={{ color: "var(--pub-fg-muted)" }}>{cs.solution}</p>
        </div>

        {/* Results */}
        <div className="mt-12" data-lux-reveal>
          <h2 className="text-2xl font-bold mb-6">Results</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {cs.results.map((result) => (
              <div
                key={result}
                className="lux-surface rounded-xl p-5 flex items-start gap-3"
              >
                <span className="mt-1.5 h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: "var(--pub-accent)" }} />
                <span className="text-sm" style={{ color: "var(--pub-fg-muted)" }}>{result}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Technologies */}
        <div className="mt-12" data-lux-reveal>
          <h2 className="text-xl font-semibold mb-4" style={{ color: "var(--pub-fg)" }}>
            Technologies
          </h2>
          <div className="flex flex-wrap gap-2">
            {cs.technologies.map((tech) => (
              <PubBadge key={tech} variant="glow">
                {tech}
              </PubBadge>
            ))}
          </div>
        </div>

        {/* Key Stats */}
        <div
          className="mt-12 flex items-center gap-8 sm:gap-12"
          data-lux-reveal
        >
          <div className="text-center">
            <p className="text-3xl font-bold" style={{ color: "var(--pub-fg)" }}>
              {cs.positions_filled}
            </p>
            <p className="mt-1 text-sm" style={{ color: "var(--pub-fg-subtle)" }}>Positions Filled</p>
          </div>
          <div className="h-10 w-px" style={{ backgroundColor: "var(--pub-border)" }} />
          <div className="text-center">
            <p className="text-3xl font-bold" style={{ color: "var(--pub-fg)" }}>{cs.timeline}</p>
            <p className="mt-1 text-sm" style={{ color: "var(--pub-fg-subtle)" }}>Timeline</p>
          </div>
        </div>

        {/* CTA */}
        <div
          className="lux-surface glow-sm rounded-2xl p-10 lg:p-14 mt-16 text-center"
          data-lux-reveal
        >
          <h2 className="text-2xl sm:text-3xl font-bold">
            Have a similar challenge?
          </h2>
          <p className="mt-3 max-w-md mx-auto" style={{ color: "var(--pub-fg-muted)" }}>
            Let us help you find the right talent for your team.
          </p>
          <div className="mt-8">
            <PubLinkButton href="/careers" variant="primary" size="lg">
              View Open Positions
            </PubLinkButton>
          </div>
        </div>
      </PubContainer>
    </section>
    </>
  );
}
