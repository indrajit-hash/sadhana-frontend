import { PubContainer } from "@/components/public/ui/pub-container";

const stats = [
  { value: "650+", label: "JRs Closed" },
  { value: "26,000+", label: "Candidates" },
  { value: "383", label: "Technologies" },
  { value: "42+", label: "Clients Served" },
];

export default function StatsSection() {
  return (
    <section className="py-16">
      <PubContainer>
        <div
          className="lux-surface rounded-2xl p-8"
          data-lux-reveal
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-3xl sm:text-4xl font-bold gradient-text">
                  {stat.value}
                </p>
                <p
                  className="mt-2 text-sm"
                  style={{ color: "var(--pub-fg-muted)" }}
                >
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </PubContainer>
    </section>
  );
}
