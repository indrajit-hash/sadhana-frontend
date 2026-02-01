import { Users, FileCheck, Award } from "lucide-react";
import { PubContainer } from "@/components/public/ui/pub-container";

const services = [
  {
    icon: Users,
    title: "Staff Augmentation",
    description:
      "Scale your team with pre-vetted professionals who integrate seamlessly into your workflow.",
    bullets: [
      "Pre-screened tech talent pool",
      "Flexible engagement models",
      "Rapid deployment in 2-4 weeks",
    ],
  },
  {
    icon: FileCheck,
    title: "Contract Hiring",
    description:
      "Find the right fit for project-based or fixed-term roles with our targeted sourcing.",
    bullets: [
      "Industry-specific expertise",
      "End-to-end hiring support",
      "Compliance & payroll handled",
    ],
  },
  {
    icon: Award,
    title: "Executive Search",
    description:
      "Place senior leaders who drive strategy and build high-performing teams.",
    bullets: [
      "C-suite & VP-level placements",
      "Confidential search process",
      "Cultural fit assessment",
    ],
  },
];

export default function ServicesOverview() {
  return (
    <section className="py-24 lg:py-32">
      <PubContainer>
        {/* Section header */}
        <div className="text-center mb-16" data-lux-reveal>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold">
            How We Help You <span className="gradient-text">Build</span>
          </h2>
          <p
            className="mt-4 text-lg max-w-2xl mx-auto"
            style={{ color: "var(--pub-fg-muted)" }}
          >
            Three specialized approaches to finding and placing the right talent
          </p>
        </div>

        {/* Cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service) => {
            const Icon = service.icon;
            return (
              <div
                key={service.title}
                className="lux-card rounded-2xl overflow-hidden p-8"
                data-lux-reveal
              >
                {/* Icon */}
                <div className="lux-chip w-12 h-12 rounded-xl flex items-center justify-center mb-6 p-0">
                  <Icon className="w-5 h-5" />
                </div>

                {/* Title */}
                <h3
                  className="text-xl font-semibold mb-3"
                  style={{ color: "var(--pub-fg)" }}
                >
                  {service.title}
                </h3>

                {/* Description */}
                <p
                  className="text-sm leading-relaxed mb-6"
                  style={{ color: "var(--pub-fg-muted)" }}
                >
                  {service.description}
                </p>

                {/* Bullet points */}
                <ul className="space-y-2">
                  {service.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2 text-sm"
                      style={{ color: "var(--pub-fg-muted)" }}
                    >
                      <span
                        className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: "var(--pub-accent)" }}
                      />
                      {bullet}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </PubContainer>
    </section>
  );
}
