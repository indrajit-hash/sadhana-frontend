export interface ParsedResume {
  // Contact
  full_name: string | null;
  email: string | null;
  phone: string | null;

  // Location
  city_of_residence: string | null;
  country_of_residence: string | null;

  // Links
  linkedin_url: string | null;
  github_id: string | null;

  // Personal
  dob: string | null; // ISO date YYYY-MM-DD if found
  languages_known: string | null; // comma-separated

  // Education
  highest_qualification: string | null;
  educational_qualification: string | null;

  // Professional
  tech_stack: string | null; // comma-separated skills
  years_experience: number | null;
}

export const PARSED_RESUME_JSON_SCHEMA = {
  type: "object" as const,
  properties: {
    full_name: { type: ["string", "null"] as const },
    email: { type: ["string", "null"] as const },
    phone: { type: ["string", "null"] as const },
    city_of_residence: { type: ["string", "null"] as const },
    country_of_residence: { type: ["string", "null"] as const },
    linkedin_url: { type: ["string", "null"] as const },
    github_id: { type: ["string", "null"] as const },
    dob: { type: ["string", "null"] as const },
    languages_known: { type: ["string", "null"] as const },
    highest_qualification: { type: ["string", "null"] as const },
    educational_qualification: { type: ["string", "null"] as const },
    tech_stack: { type: ["string", "null"] as const },
    years_experience: { type: ["number", "null"] as const },
  },
  required: [
    "full_name",
    "email",
    "phone",
    "city_of_residence",
    "country_of_residence",
    "linkedin_url",
    "github_id",
    "dob",
    "languages_known",
    "highest_qualification",
    "educational_qualification",
    "tech_stack",
    "years_experience",
  ] as const,
};
