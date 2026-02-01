import { PubContainer } from "@/components/public/ui/pub-container";

const steps = [
  {
    number: "01",
    title: "Understand",
    description:
      "We deeply analyze your requirements, team culture, and technical needs.",
  },
  {
    number: "02",
    title: "Source",
    description:
      "Our database of 26,000+ candidates is searched and matched using AI-powered tools.",
  },
  {
    number: "03",
    title: "Screen",
    description:
      "Multi-stage assessment: technical screening, coding tests, and culture fit evaluation.",
  },
  {
    number: "04",
    title: "Place",
    description:
      "We handle offer negotiations, onboarding support, and post-placement check-ins.",
  },
];

export default function ProcessSection() {
  return (
    <section className="py-24 lg:py-32">
      <PubContainer>
        {/* Section header */}
        <div className="text-center mb-16" data-lux-reveal>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold">
            Our <span className="gradient-text">Process</span>
          </h2>
        </div>

        {/* Steps grid */}
        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6">
          {/* Connecting line - horizontal on desktop */}
          <div
            className="hidden lg:block absolute top-10 left-[12.5%] right-[12.5%] h-px"
            style={{ backgroundColor: "var(--pub-border)" }}
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(to right, transparent, var(--pub-accent-glow), transparent)",
              }}
            />
          </div>

          {/* Connecting line - vertical on mobile */}
          <div
            className="lg:hidden absolute top-0 bottom-0 left-10 w-px sm:hidden"
            style={{ backgroundColor: "var(--pub-border)" }}
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(to bottom, transparent, var(--pub-accent-glow), transparent)",
              }}
            />
          </div>

          {steps.map((step) => (
            <div
              key={step.number}
              className="relative flex flex-col items-center text-center"
              data-lux-reveal
            >
              {/* Number badge */}
              <div
                className="relative z-10 flex items-center justify-center w-20 h-20 rounded-full"
                style={{
                  border: "1px solid var(--pub-accent-glow)",
                  backgroundColor: "var(--pub-accent-soft)",
                }}
              >
                <span
                  className="text-lg font-bold"
                  style={{ color: "var(--pub-accent)" }}
                >
                  {step.number}
                </span>
              </div>

              {/* Title */}
              <h3
                className="mt-6 text-lg font-semibold"
                style={{ color: "var(--pub-fg)" }}
              >
                {step.title}
              </h3>

              {/* Description */}
              <p
                className="mt-2 text-sm leading-relaxed max-w-xs"
                style={{ color: "var(--pub-fg-muted)" }}
              >
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </PubContainer>
    </section>
  );
}
