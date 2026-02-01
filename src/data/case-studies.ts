export interface CaseStudy {
  slug: string;
  title: string;
  client: string;
  industry: string;
  challenge: string;
  solution: string;
  results: string[];
  technologies: string[];
  positions_filled: number;
  timeline: string;
}

export const caseStudies: CaseStudy[] = [
  {
    slug: "fintech-engineering-team",
    title: "Building a 15-Person Engineering Team for a FinTech Startup",
    client: "Series B FinTech Company",
    industry: "FinTech",
    challenge:
      "A rapidly growing payments platform needed to triple their engineering team within 3 months to meet product deadlines. Their internal recruiting couldn't keep up with the volume and specialized skill requirements.",
    solution:
      "We deployed a dedicated sourcing team leveraging our 26K+ candidate database. Our AI-powered matching identified candidates with specific payments/compliance experience. Multi-stage screening included live coding assessments and culture-fit interviews.",
    results: [
      "15 engineers placed in 10 weeks",
      "92% retention rate after 12 months",
      "Average time-to-offer: 18 days",
      "40% reduction in cost-per-hire vs. agency rates",
    ],
    technologies: [
      "React",
      "Node.js",
      "TypeScript",
      "PostgreSQL",
      "AWS",
      "Kubernetes",
    ],
    positions_filled: 15,
    timeline: "10 weeks",
  },
  {
    slug: "enterprise-contract-staffing",
    title: "Contract Staffing for Enterprise Digital Transformation",
    client: "Fortune 500 IT Services Company",
    industry: "Enterprise IT",
    challenge:
      "A major IT services provider needed 50+ contract professionals across multiple technology stacks for a large-scale digital transformation project with strict compliance requirements.",
    solution:
      "We leveraged our pre-screened talent pool and compliance management infrastructure to rapidly deploy qualified professionals. Our team handled all aspects of onboarding, payroll, and compliance documentation.",
    results: [
      "52 contractors deployed in 6 weeks",
      "98% client satisfaction score",
      "Zero compliance violations",
      "Contract extended twice due to quality of talent",
    ],
    technologies: ["Java", "Spring Boot", ".NET", "Azure", "SAP", "Oracle"],
    positions_filled: 52,
    timeline: "6 weeks",
  },
  {
    slug: "saas-leadership-search",
    title: "Executive Search for a SaaS Scale-Up",
    client: "B2B SaaS Platform",
    industry: "SaaS",
    challenge:
      "A growing SaaS company needed a VP of Engineering and two Senior Engineering Managers to lead their transition from startup to scale-up. The roles required a rare combination of technical depth and people leadership.",
    solution:
      "Our executive search team conducted a confidential, targeted outreach campaign across the SaaS ecosystem. We assessed candidates on both technical architecture skills and leadership capabilities through structured behavioral interviews.",
    results: [
      "3 senior leaders placed in 8 weeks",
      "All 3 hires still in role after 18 months",
      "Engineering team grew 4x under new leadership",
      "Product velocity increased 60%",
    ],
    technologies: ["Python", "React", "AWS", "Terraform", "Datadog"],
    positions_filled: 3,
    timeline: "8 weeks",
  },
];
