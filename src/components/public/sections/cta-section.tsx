import { PubContainer } from "@/components/public/ui/pub-container";
import { PubLinkButton } from "@/components/public/ui/pub-button";

export default function CTASection() {
  return (
    <section className="py-24 lg:py-32">
      <PubContainer>
        <div
          className="lux-surface glow-sm rounded-3xl p-12 lg:p-16 text-center"
          data-lux-reveal
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold">
            Ready to Build Your Team?
          </h2>
          <p
            className="mt-4 text-lg max-w-xl mx-auto"
            style={{ color: "var(--pub-fg-muted)" }}
          >
            Browse our open positions or get in touch to discuss your hiring
            needs.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <PubLinkButton href="/careers" variant="primary" size="lg">
              View Open Positions
            </PubLinkButton>
            <PubLinkButton
              href="mailto:hello@airful.io"
              variant="outline"
              size="lg"
            >
              Contact Us
            </PubLinkButton>
          </div>
        </div>
      </PubContainer>
    </section>
  );
}
