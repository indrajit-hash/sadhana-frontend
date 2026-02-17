import type { Metadata } from "next";
import Link from "next/link";
import { PubContainer } from "@/components/public/ui/pub-container";
import { PubBadge } from "@/components/public/ui/pub-badge";
import { JsonLd, breadcrumbJsonLd } from "@/lib/jsonld";
import { caseStudies } from "@/data/case-studies";

export const metadata: Metadata = {
  title: "Case Studies | Airful",
  description:
    "See how Airful has helped companies build teams, scale operations, and find exceptional talent across industries.",
  alternates: { canonical: "/case-studies" },
  openGraph: {
    title: "Case Studies",
    description:
      "See how Airful has helped companies build teams, scale operations, and find exceptional talent.",
    url: "/case-studies",
  },
};

export default function CaseStudiesPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: "https://airful.work" },
          { name: "Case Studies", url: "https://airful.work/case-studies" },
        ])}
      />
      {/* ── Hero ── */}
      <section className="py-24 lg:py-32">
        <PubContainer>
          <div className="flex flex-col items-center text-center" data-lux-reveal>
            <PubBadge variant="glow">Case Studies</PubBadge>

            <h1 className="mt-8 text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-tight tracking-tight">
              Real <span className="gradient-text">Results</span>, Real Impact
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-relaxed" style={{ color: "var(--pub-fg-muted)" }}>
              Explore how we have helped companies across industries build
              high-performing teams and deliver on their goals.
            </p>
          </div>
        </PubContainer>
      </section>

      {/* ── Case Study Cards ── */}
      <section className="pb-24 lg:pb-32">
        <PubContainer>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {caseStudies.map((cs) => {
              const visibleTechs = cs.technologies.slice(0, 4);
              const remaining = cs.technologies.length - 4;

              return (
                <Link
                  key={cs.slug}
                  href={`/case-studies/${cs.slug}`}
                  className="lux-card rounded-2xl p-8 block group"
                  data-lux-reveal
                >
                  {/* Industry badge */}
                  <PubBadge variant="outline">{cs.industry}</PubBadge>

                  {/* Title */}
                  <h2 className="mt-4 text-xl font-semibold transition-colors" style={{ color: "var(--pub-fg)" }}>
                    {cs.title}
                  </h2>

                  {/* Challenge excerpt */}
                  <p className="mt-3 text-sm leading-relaxed line-clamp-2" style={{ color: "var(--pub-fg-muted)" }}>
                    {cs.challenge}
                  </p>

                  {/* Key metrics */}
                  <div className="flex items-center gap-6 mt-5 text-sm" style={{ color: "var(--pub-fg-muted)" }}>
                    <span>
                      <span className="font-semibold" style={{ color: "var(--pub-fg)" }}>
                        {cs.positions_filled}
                      </span>{" "}
                      positions filled
                    </span>
                    <span className="h-4 w-px" style={{ backgroundColor: "var(--pub-border)" }} />
                    <span>
                      <span className="font-semibold" style={{ color: "var(--pub-fg)" }}>
                        {cs.timeline}
                      </span>{" "}
                      timeline
                    </span>
                  </div>

                  {/* Tech stack */}
                  <div className="flex flex-wrap gap-1.5 mt-5">
                    {visibleTechs.map((tech) => (
                      <PubBadge key={tech} variant="glow">
                        {tech}
                      </PubBadge>
                    ))}
                    {remaining > 0 && (
                      <PubBadge variant="default">+{remaining} more</PubBadge>
                    )}
                  </div>

                  {/* Read more link */}
                  <p className="mt-6 text-sm font-medium transition-colors" style={{ color: "var(--pub-accent)" }}>
                    Read case study &rarr;
                  </p>
                </Link>
              );
            })}
          </div>
        </PubContainer>
      </section>
    </>
  );
}
