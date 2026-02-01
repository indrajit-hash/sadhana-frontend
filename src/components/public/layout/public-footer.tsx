import Link from "next/link";
import Image from "next/image";
import { Linkedin, Instagram, Mail } from "lucide-react";
import { PubContainer } from "@/components/public/ui/pub-container";

const socialLinks = [
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/airful/",
    icon: Linkedin,
  },
  {
    label: "Instagram",
    href: "https://instagram.com/airful",
    icon: Instagram,
  },
  {
    label: "Email",
    href: "mailto:hello@airful.io",
    icon: Mail,
  },
];

const servicesLinks = [
  { label: "Staff Augmentation", href: "/case-studies" },
  { label: "Contract Hiring", href: "/case-studies" },
  { label: "Executive Search", href: "/case-studies" },
];

const companyLinks = [
  { label: "About", href: "/about" },
  { label: "Case Studies", href: "/case-studies" },
  { label: "Careers", href: "/careers" },
];

const legalLinks = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

export default function PublicFooter() {
  return (
    <footer
      className="border-t"
      style={{
        borderColor: "var(--pub-border)",
        backgroundColor: "var(--pub-bg)",
      }}
    >
      <PubContainer>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 py-16">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link href="/" className="inline-block">
              <Image
                src="/logoairful.png"
                alt="Airful"
                width={60}
                height={50}
              />
            </Link>
            <p
              className="text-sm leading-relaxed"
              style={{ color: "var(--pub-fg-muted)" }}
            >
              Finding exceptional talent for ambitious companies.
            </p>
            <div className="flex items-center gap-3 pt-2">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-full border transition-colors duration-200"
                  style={{
                    backgroundColor: "var(--pub-surface)",
                    borderColor: "var(--pub-border)",
                    color: "var(--pub-fg-muted)",
                  }}
                  aria-label={social.label}
                >
                  <social.icon size={16} />
                </a>
              ))}
            </div>
          </div>

          {/* Services Column */}
          <div>
            <h4
              className="text-sm font-semibold mb-4"
              style={{ color: "var(--pub-fg)" }}
            >
              Services
            </h4>
            <ul className="space-y-3">
              {servicesLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm transition-colors duration-200"
                    style={{ color: "var(--pub-fg-muted)" }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Column */}
          <div>
            <h4
              className="text-sm font-semibold mb-4"
              style={{ color: "var(--pub-fg)" }}
            >
              Company
            </h4>
            <ul className="space-y-3">
              {companyLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm transition-colors duration-200"
                    style={{ color: "var(--pub-fg-muted)" }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Column */}
          <div>
            <h4
              className="text-sm font-semibold mb-4"
              style={{ color: "var(--pub-fg)" }}
            >
              Legal
            </h4>
            <ul className="space-y-3">
              {legalLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm transition-colors duration-200"
                    style={{ color: "var(--pub-fg-muted)" }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div
          className="border-t py-6 flex flex-col sm:flex-row items-center justify-between gap-4"
          style={{ borderColor: "var(--pub-border)" }}
        >
          <p className="text-xs" style={{ color: "var(--pub-fg-subtle)" }}>
            &copy; {new Date().getFullYear()} Airful. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/privacy"
              className="text-xs transition-colors"
              style={{ color: "var(--pub-fg-subtle)" }}
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="text-xs transition-colors"
              style={{ color: "var(--pub-fg-subtle)" }}
            >
              Terms
            </Link>
          </div>
        </div>
      </PubContainer>
    </footer>
  );
}
