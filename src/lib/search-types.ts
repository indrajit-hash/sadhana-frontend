export interface ParsedSearch {
  filters: {
    tech_stack?: string[];
    city?: string[];
    country?: string[];
    years_experience_gte?: number;
    years_experience_lte?: number;
    current_ctc_lpa_gte?: number;
    current_ctc_lpa_lte?: number;
    expected_ctc_lpa_lte?: number;
    notice_period_days_lte?: number;
    general_status?: string[];
    source_name?: string[];
  };
  freetext_terms: string[];
  explanation: string;
}

export const PARSED_SEARCH_JSON_SCHEMA = {
  type: "object" as const,
  properties: {
    filters: {
      type: "object" as const,
      properties: {
        tech_stack: { type: "array" as const, items: { type: "string" as const } },
        city: { type: "array" as const, items: { type: "string" as const } },
        country: { type: "array" as const, items: { type: "string" as const } },
        years_experience_gte: { type: "number" as const },
        years_experience_lte: { type: "number" as const },
        current_ctc_lpa_gte: { type: "number" as const },
        current_ctc_lpa_lte: { type: "number" as const },
        expected_ctc_lpa_lte: { type: "number" as const },
        notice_period_days_lte: { type: "number" as const },
        general_status: { type: "array" as const, items: { type: "string" as const } },
        source_name: { type: "array" as const, items: { type: "string" as const } },
      },
    },
    freetext_terms: { type: "array" as const, items: { type: "string" as const } },
    explanation: { type: "string" as const },
  },
  required: ["filters", "freetext_terms", "explanation"] as const,
};
