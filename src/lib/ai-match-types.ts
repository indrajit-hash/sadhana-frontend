export interface AIMatchResult {
  id: string;
  organization_id: string;
  candidate_id: string;
  job_requisition_id: string;
  overall_score: number;
  tech_score: number | null;
  experience_score: number | null;
  location_score: number | null;
  skills_score: number | null;
  reasoning: string | null;
  strengths: string[];
  gaps: string[];
  model_used: string | null;
  scored_at: string;
  scored_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  candidate_name?: string;
  jr_number?: string;
  position_name?: string;
}

export interface MatchWeights {
  tech: number;
  experience: number;
  location: number;
  skills: number;
}

export const DEFAULT_MATCH_WEIGHTS: MatchWeights = {
  tech: 40,
  experience: 25,
  location: 15,
  skills: 20,
};

export function scoreColor(score: number): string {
  if (score >= 80) return "bg-green-500/15 text-green-400 border-green-500/20";
  if (score >= 60) return "bg-amber-500/15 text-amber-400 border-amber-500/20";
  return "bg-red-500/15 text-red-400 border-red-500/20";
}
