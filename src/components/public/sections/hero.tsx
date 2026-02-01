"use client";

import { motion } from "framer-motion";
import { PubContainer } from "@/components/public/ui/pub-container";
import { PubBadge } from "@/components/public/ui/pub-badge";
import { PubLinkButton } from "@/components/public/ui/pub-button";

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" as const } },
};

const stats = [
  { value: "650+", label: "JRs Closed" },
  { value: "26,000+", label: "Candidates" },
  { value: "42+", label: "Clients" },
];

export default function Hero() {
  return (
    <section className="hero-bg relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Grid overlay */}
      <div className="hero-grid absolute inset-0 pointer-events-none" />

      <PubContainer size="lg" className="relative z-10 py-32 lg:py-40">
        <motion.div
          className="flex flex-col items-center text-center"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Badge */}
          <motion.div variants={itemVariants}>
            <PubBadge variant="glow">Staff Augmentation &amp; Recruitment</PubBadge>
          </motion.div>

          {/* Headline */}
          <motion.h1
            className="mt-8 text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-tight tracking-tight"
            variants={itemVariants}
          >
            We Find the{" "}
            <span className="gradient-text">Talent</span> That Drives
            <br className="hidden sm:block" /> Your{" "}
            <span className="gradient-text">Business</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            className="mt-6 max-w-2xl text-lg leading-relaxed"
            style={{ color: "var(--pub-fg-muted)" }}
            variants={itemVariants}
          >
            Airful connects ambitious companies with exceptional professionals.
            From contract staffing to executive search, we deliver the right
            people for your growth.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            className="mt-10 flex flex-col sm:flex-row items-center gap-4"
            variants={itemVariants}
          >
            <PubLinkButton href="/careers" variant="primary" size="lg">
              Browse Open Positions
            </PubLinkButton>
            <PubLinkButton href="/about" variant="outline" size="lg">
              Work With Us
            </PubLinkButton>
          </motion.div>

          {/* Stats */}
          <motion.div
            className="mt-20 flex items-center gap-8 sm:gap-12"
            variants={itemVariants}
          >
            {stats.map((stat, i) => (
              <div key={stat.label} className="flex items-center gap-8 sm:gap-12">
                {i > 0 && (
                  <div
                    className="h-10 w-px"
                    style={{ backgroundColor: "var(--pub-border)" }}
                  />
                )}
                <div className="text-center">
                  <p
                    className="text-2xl sm:text-3xl font-bold"
                    style={{ color: "var(--pub-fg)" }}
                  >
                    {stat.value}
                  </p>
                  <p
                    className="mt-1 text-sm"
                    style={{ color: "var(--pub-fg-subtle)" }}
                  >
                    {stat.label}
                  </p>
                </div>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </PubContainer>
    </section>
  );
}
