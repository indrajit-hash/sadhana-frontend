import type { Metadata } from "next";
import { PubContainer } from "@/components/public/ui/pub-container";
import { PubBadge } from "@/components/public/ui/pub-badge";
import { PubLinkButton } from "@/components/public/ui/pub-button";

export const metadata: Metadata = {
  title: "About | Airful",
  description:
    "Airful is a technology-driven staffing company that helps businesses scale with the right people through AI-powered recruitment and deep industry expertise.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Airful",
    description:
      "Technology-driven staffing company with 26,000+ pre-screened professionals across 383+ technologies.",
    url: "/about",
  },
};

export default function AboutPage() {
  return (
    <>
      {/* ── Hero ── */}
      <section className="py-24 lg:py-32">
        <PubContainer>
          <div className="flex flex-col items-center text-center" data-lux-reveal>
            <PubBadge variant="glow">About Airful</PubBadge>

            <h1 className="mt-8 text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-tight tracking-tight">
              We Connect <span className="gradient-text">Talent</span> With
              Opportunity
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-relaxed" style={{ color: "var(--pub-fg-muted)" }}>
              Airful is a technology-driven staffing company that helps
              businesses scale with the right people.
            </p>
          </div>
        </PubContainer>
      </section>

      {/* ── Our Story ── */}
      <section className="py-16">
        <PubContainer>
          <div
            className="lux-surface rounded-2xl p-8 lg:p-12"
            data-lux-reveal
          >
            <h2 className="text-3xl sm:text-4xl font-bold mb-8">Our Story</h2>

            <div className="space-y-6 leading-relaxed max-w-3xl" style={{ color: "var(--pub-fg-muted)" }}>
              <p>
                Founded with a mission to transform how companies find talent,
                Airful combines deep industry expertise with modern technology to
                deliver recruitment solutions that work.
              </p>
              <p>
                We maintain a database of over 26,000 pre-screened professionals
                across 383+ technologies, enabling us to match the right
                candidates to the right roles quickly and accurately.
              </p>
              <p>
                Our AI-powered search and multi-stage screening process ensures
                that every candidate we present has been thoroughly evaluated for
                technical skills, cultural fit, and career alignment.
              </p>
            </div>
          </div>
        </PubContainer>
      </section>

      {/* ── Values ── */}
      <section className="py-16">
        <PubContainer>
          <div className="text-center mb-16" data-lux-reveal>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold">
              What Sets Us Apart
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="lux-card rounded-2xl p-8" data-lux-reveal>
              <h3 className="text-xl font-semibold mb-3" style={{ color: "var(--pub-fg)" }}>
                Technology-First Approach
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--pub-fg-muted)" }}>
                We use AI-powered tools to search, screen, and match candidates,
                reducing time-to-hire while improving quality.
              </p>
            </div>

            <div className="lux-card rounded-2xl p-8" data-lux-reveal>
              <h3 className="text-xl font-semibold mb-3" style={{ color: "var(--pub-fg)" }}>
                Deep Industry Expertise
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--pub-fg-muted)" }}>
                Our team has placed professionals across FinTech, SaaS,
                Enterprise IT, and emerging tech sectors.
              </p>
            </div>

            <div className="lux-card rounded-2xl p-8" data-lux-reveal>
              <h3 className="text-xl font-semibold mb-3" style={{ color: "var(--pub-fg)" }}>
                End-to-End Support
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--pub-fg-muted)" }}>
                From requirements analysis to post-placement check-ins, we
                handle every step of the hiring journey.
              </p>
            </div>
          </div>
        </PubContainer>
      </section>

      {/* ── CTA ── */}
      <section className="py-24">
        <PubContainer>
          <div className="text-center" data-lux-reveal>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold">
              Ready to find your next hire?
            </h2>
            <div className="mt-10">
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
