"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Sparkles, Brain, Users } from "lucide-react";

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
} as const;

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" as const },
  },
};

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI-powered job matching",
    desc: "Matched to roles that fit your skills and goals",
  },
  {
    icon: Brain,
    title: "Career intelligence",
    desc: "Market insights and salary benchmarks in real time",
  },
  {
    icon: Users,
    title: "Direct company connections",
    desc: "Skip the noise — connect with hiring teams directly",
  },
];

export function AuthBrandPanel() {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#FAF9F7] border-r border-[#E5E2DC]">
      {/* Ambient sage glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(800px circle at 50% 40%, rgba(123,143,123,0.10), transparent 70%)",
        }}
      />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 flex max-w-sm flex-col items-center px-8 text-center"
      >
        {/* Logo */}
        <motion.div variants={itemVariants}>
          <Image
            src="/logoairful.png"
            alt="Airful"
            width={44}
            height={44}
            className="rounded-xl"
            priority
          />
        </motion.div>

        {/* Heading — Cormorant Garamond via CSS variable */}
        <motion.h2
          variants={itemVariants}
          className="mt-6 text-3xl font-semibold tracking-tight text-[#1C1C1E]"
          style={{ fontFamily: "var(--font-heading), 'Cormorant Garamond', Georgia, serif" }}
        >
          Your career, with{" "}
          <span className="italic text-[#7B8F7B]">clarity</span>
        </motion.h2>

        <motion.p
          variants={itemVariants}
          className="mt-3 text-sm leading-relaxed text-[#6B6B6F]"
          style={{ fontFamily: "var(--font-body), 'DM Sans', system-ui, sans-serif" }}
        >
          Sadhana connects you with the right opportunities through
          AI-powered matching and real-time career intelligence.
        </motion.p>

        {/* Feature bullets */}
        <motion.div variants={itemVariants} className="mt-8 w-full space-y-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="flex items-start gap-3 text-left"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[rgba(123,143,123,0.12)]">
                  <Icon className="h-4 w-4 text-[#5C6F5C]" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#1C1C1E]">
                    {f.title}
                  </p>
                  <p className="text-xs text-[#8E8E93]">{f.desc}</p>
                </div>
              </div>
            );
          })}
        </motion.div>

        {/* Trust line */}
        <motion.p
          variants={itemVariants}
          className="mt-10 text-xs text-[#8E8E93]"
        >
          Powered by Airful
        </motion.p>
      </motion.div>
    </div>
  );
}
