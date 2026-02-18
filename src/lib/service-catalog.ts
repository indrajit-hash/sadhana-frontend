export interface ServiceTool {
  id: string;
  name: string;
  description: string;
  longDescription: string;
  priceInr: number;      // paise (49900 = ₹499)
  priceUsd: number;      // cents (900 = $9)
  icon: string;          // lucide-react icon name
  inputFields: string[]; // fields needed from candidate
  estimatedTime: string; // "~30 seconds"
}

export const SERVICE_CATALOG: ServiceTool[] = [
  {
    id: "resume-rewrite",
    name: "Resume Rewrite",
    description: "ATS-optimized resume tailored to your target role",
    longDescription:
      "Get a professionally rewritten resume optimized for applicant tracking systems. We analyze your experience, skills, and target role to create a resume that highlights your strengths and addresses common screening criteria.",
    priceInr: 49900,
    priceUsd: 900,
    icon: "FileEdit",
    inputFields: ["resume_text", "target_role"],
    estimatedTime: "~30 seconds",
  },
  {
    id: "linkedin-audit",
    name: "LinkedIn Profile Audit",
    description: "Scorecard with line-by-line rewrite suggestions",
    longDescription:
      "Get a detailed audit of your LinkedIn profile with specific rewrite suggestions for your headline, summary, experience, and skills sections. Includes a scoring rubric and priority fixes.",
    priceInr: 29900,
    priceUsd: 500,
    icon: "UserCheck",
    inputFields: ["linkedin_url", "linkedin_content"],
    estimatedTime: "~30 seconds",
  },
  {
    id: "interview-prep",
    name: "Interview Prep Pack",
    description: "20 role-specific questions with model answers",
    longDescription:
      "Get 20 practice questions tailored to your target role — a mix of behavioral and technical questions with detailed model answers using the STAR framework. Covers common patterns from real interviews.",
    priceInr: 19900,
    priceUsd: 400,
    icon: "MessageCircleQuestion",
    inputFields: ["resume_text", "target_role"],
    estimatedTime: "~45 seconds",
  },
  {
    id: "career-roadmap",
    name: "Career Roadmap",
    description: "Visual path from current role to your dream job",
    longDescription:
      "Get a personalized career roadmap mapping the path from where you are today to your target role. Includes skill gaps to close, certifications to earn, and a realistic timeline with milestones.",
    priceInr: 39900,
    priceUsd: 700,
    icon: "Map",
    inputFields: ["resume_text", "target_role", "dream_role"],
    estimatedTime: "~30 seconds",
  },
  {
    id: "salary-brief",
    name: "Salary Negotiation Brief",
    description: "Market data + personalized negotiation scripts",
    longDescription:
      "Get a negotiation playbook with current market compensation data for your role and location, plus word-for-word scripts for salary discussions. Includes counter-offer strategies and timing advice.",
    priceInr: 14900,
    priceUsd: 300,
    icon: "IndianRupee",
    inputFields: ["offer_details"],
    estimatedTime: "~20 seconds",
  },
  {
    id: "mock-interview",
    name: "Mock Interview",
    description: "AI-powered practice interview with scoring",
    longDescription:
      "Practice a realistic 10-question interview for your target role. The AI interviewer asks follow-up questions just like a real interview. After completing all questions, you get a detailed scorecard with improvement areas.",
    priceInr: 9900,
    priceUsd: 200,
    icon: "Mic",
    inputFields: ["target_role"],
    estimatedTime: "~10 minutes (interactive)",
  },
];

export function getServiceById(id: string): ServiceTool | undefined {
  return SERVICE_CATALOG.find((s) => s.id === id);
}

export function getPrice(service: ServiceTool, currency: "inr" | "usd"): number {
  return currency === "inr" ? service.priceInr : service.priceUsd;
}

export function formatPrice(amountMinor: number, currency: "inr" | "usd"): string {
  if (currency === "inr") {
    return `₹${(amountMinor / 100).toLocaleString("en-IN")}`;
  }
  return `$${(amountMinor / 100).toFixed(0)}`;
}
