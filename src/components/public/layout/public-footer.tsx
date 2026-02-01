import Link from "next/link";
import Image from "next/image";
import { Linkedin, Twitter, Instagram, Mail } from "lucide-react";
import { PubContainer } from "@/components/public/ui/pub-container";

const socialLinks = [
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/airful/",
    icon: Linkedin,
  },
  {
    label: "Twitter",
    href: "https://twitter.com/airful",
    icon: Twitter,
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
    <footer className="border-t border-zinc-800 bg-black">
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
            <p className="text-sm text-zinc-400 leading-relaxed">
              Finding exceptional talent for ambitious companies.
            </p>
            <div className="flex items-center gap-3 pt-2">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-full bg-zinc-900/70 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600 transition-colors duration-200"
                  aria-label={social.label}
                >
                  <social.icon size={16} />
                </a>
              ))}
            </div>
          </div>

          {/* Services Column */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Services</h4>
            <ul className="space-y-3">
              {servicesLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-zinc-400 hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Column */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Company</h4>
            <ul className="space-y-3">
              {companyLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-zinc-400 hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Column */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Legal</h4>
            <ul className="space-y-3">
              {legalLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-zinc-400 hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-zinc-800 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-zinc-500">
            &copy; {new Date().getFullYear()} Airful. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/privacy"
              className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              Terms
            </Link>
          </div>
        </div>
      </PubContainer>
    </footer>
  );
}
