import type { Metadata } from "next";
import { PubContainer } from "@/components/public/ui/pub-container";
import { PubBadge } from "@/components/public/ui/pub-badge";

export const metadata: Metadata = {
  title: "Privacy Policy | Airful",
  description:
    "Learn how Airful collects, uses, and protects your personal information.",
};

export default function PrivacyPage() {
  return (
    <section className="py-24 lg:py-32">
      <PubContainer size="md">
        <div className="flex flex-col items-center text-center mb-16" data-lux-reveal>
          <PubBadge>Legal</PubBadge>
          <h1 className="mt-8 text-4xl sm:text-5xl font-bold leading-tight tracking-tight">
            Privacy Policy
          </h1>
          <p className="mt-4 text-sm text-zinc-500">
            Last updated: February 1, 2026
          </p>
        </div>

        <div className="prose-invert space-y-10 text-zinc-400 leading-relaxed max-w-3xl mx-auto" data-lux-reveal>
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">1. Information We Collect</h2>
            <p>
              When you apply for a position through our website, we collect personal information
              you provide directly, including your name, email address, phone number, city and
              country of residence, years of experience, current compensation, technical skills,
              LinkedIn profile URL, educational qualifications, and resume.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">2. How We Use Your Information</h2>
            <p>We use the information we collect to:</p>
            <ul className="list-disc list-inside mt-3 space-y-2">
              <li>Process your job application and match you with suitable positions</li>
              <li>Communicate with you about your application status</li>
              <li>Improve our recruitment services and candidate experience</li>
              <li>Comply with legal obligations</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">3. Data Storage & Security</h2>
            <p>
              Your data is stored securely using industry-standard encryption and access controls.
              Resumes are stored in secured cloud storage. We retain your information for the
              duration necessary to fulfill the purposes outlined in this policy, or as required
              by law.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">4. Information Sharing</h2>
            <p>
              We share your information only with the hiring organizations for positions you have
              applied to. We do not sell your personal information to third parties. We may
              disclose information when required by law or to protect our rights.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">5. Your Rights</h2>
            <p>You have the right to:</p>
            <ul className="list-disc list-inside mt-3 space-y-2">
              <li>Access the personal information we hold about you</li>
              <li>Request correction of inaccurate information</li>
              <li>Request deletion of your personal information</li>
              <li>Withdraw your application at any time</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">6. Contact Us</h2>
            <p>
              If you have questions about this privacy policy or wish to exercise your rights,
              contact us at{" "}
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
