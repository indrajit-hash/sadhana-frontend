import type { Metadata } from "next";
import { PubContainer } from "@/components/public/ui/pub-container";
import { PubBadge } from "@/components/public/ui/pub-badge";

export const metadata: Metadata = {
  title: "Terms of Service | Airful",
  description:
    "Terms and conditions governing the use of Airful's website and recruitment services.",
};

export default function TermsPage() {
  return (
    <section className="py-24 lg:py-32">
      <PubContainer size="md">
        <div className="flex flex-col items-center text-center mb-16" data-lux-reveal>
          <PubBadge>Legal</PubBadge>
          <h1 className="mt-8 text-4xl sm:text-5xl font-bold leading-tight tracking-tight">
            Terms of Service
          </h1>
          <p className="mt-4 text-sm text-zinc-500">
            Last updated: February 1, 2026
          </p>
        </div>

        <div className="prose-invert space-y-10 text-zinc-400 leading-relaxed max-w-3xl mx-auto" data-lux-reveal>
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">1. Acceptance of Terms</h2>
            <p>
              By accessing and using the Airful website and services, you agree to be bound by
              these Terms of Service. If you do not agree with any part of these terms, you
              should not use our services.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">2. Services</h2>
            <p>
              Airful provides recruitment and staffing services, including staff augmentation,
              contract hiring, and executive search. Our website allows candidates to browse
              open positions and submit job applications.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">3. Job Applications</h2>
            <p>
              When submitting a job application through our website, you represent that all
              information provided is accurate and complete. Submitting false or misleading
              information may result in disqualification from consideration.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">4. Intellectual Property</h2>
            <p>
              All content on this website, including text, graphics, logos, and software, is the
              property of Airful or its licensors and is protected by applicable intellectual
              property laws. You may not reproduce, distribute, or create derivative works
              without our written permission.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">5. Limitation of Liability</h2>
            <p>
              Airful provides its services on an &quot;as is&quot; basis. We make no warranties
              regarding employment outcomes or placement guarantees. Airful shall not be liable
              for any indirect, incidental, or consequential damages arising from the use of
              our services.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">6. Modifications</h2>
            <p>
              We reserve the right to modify these terms at any time. Changes will be effective
              immediately upon posting to this page. Your continued use of our services
              constitutes acceptance of the revised terms.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">7. Contact</h2>
            <p>
              For questions about these terms, contact us at{" "}
              <a href="mailto:hello@airful.io" className="text-[#227774] hover:underline">
                hello@airful.io
              </a>.
            </p>
          </div>
        </div>
      </PubContainer>
    </section>
  );
}
