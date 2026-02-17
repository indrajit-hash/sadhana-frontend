"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { PubContainer } from "@/components/public/ui/pub-container";
import { PubLinkButton } from "@/components/public/ui/pub-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Case Studies", href: "/case-studies" },
  { label: "Careers", href: "/careers" },
  { label: "Jobs", href: "/jobs" },
];

export default function PublicHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md border-b"
      style={{
        backgroundColor: "var(--pub-header-bg)",
        borderColor: "var(--pub-border)",
      }}
    >
      <PubContainer>
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex-shrink-0">
            <Image
              src="/logoairful.png"
              alt="Airful"
              width={60}
              height={50}
              priority
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm transition-colors duration-200"
                style={{ color: "var(--pub-fg-muted)" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.color = "var(--pub-fg)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color = "var(--pub-fg-muted)")
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Desktop CTA + Theme Toggle */}
          <div className="hidden md:flex items-center gap-3">
            <ThemeToggle />
            <PubLinkButton href="/careers" variant="primary" size="sm">
              Work With Us
            </PubLinkButton>
          </div>

          {/* Mobile Hamburger */}
          <button
            className="md:hidden p-2 transition-colors"
            style={{ color: "var(--pub-fg-muted)" }}
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </PubContainer>

      {/* Mobile Menu */}
      <div
        className={cn(
          "md:hidden overflow-hidden transition-all duration-300 ease-in-out backdrop-blur-md",
          mobileOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        )}
        style={{
          backgroundColor: "var(--pub-header-bg)",
          borderTop: mobileOpen
            ? "1px solid var(--pub-border)"
            : "0px solid transparent",
        }}
      >
        <PubContainer>
          <nav className="flex flex-col gap-1 py-4">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm py-2 px-3 rounded-lg transition-colors duration-200"
                style={{ color: "var(--pub-fg-muted)" }}
                onClick={() => setMobileOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-3 px-3 flex items-center gap-3">
              <ThemeToggle />
              <PubLinkButton
                href="/careers"
                variant="primary"
                size="sm"
                className="flex-1"
              >
                Work With Us
              </PubLinkButton>
            </div>
          </nav>
        </PubContainer>
      </div>
    </header>
  );
}
