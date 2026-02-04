-- AI Match Results: Store candidate-JR match scores from LLM evaluation

-- ══════════════════════════════════════════════════════════════════════════════
-- Table: ai_match_results
-- ══════════════════════════════════════════════════════════════════════════════

CREATE TABLE ai_match_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  job_requisition_id UUID NOT NULL REFERENCES job_requisitions(id) ON DELETE CASCADE,

  overall_score INTEGER NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  tech_score INTEGER CHECK (tech_score BETWEEN 0 AND 100),
  experience_score INTEGER CHECK (experience_score BETWEEN 0 AND 100),
  location_score INTEGER CHECK (location_score BETWEEN 0 AND 100),
  skills_score INTEGER CHECK (skills_score BETWEEN 0 AND 100),

  reasoning TEXT,
  strengths TEXT[],
  gaps TEXT[],

  model_used TEXT,
  scored_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  scored_by UUID REFERENCES profiles(id) ON DELETE SET NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (candidate_id, job_requisition_id)
);

CREATE INDEX idx_match_results_candidate ON ai_match_results(candidate_id, overall_score DESC);
CREATE INDEX idx_match_results_jr ON ai_match_results(job_requisition_id, overall_score DESC);
CREATE INDEX idx_match_results_org ON ai_match_results(organization_id);

CREATE TRIGGER handle_updated_at BEFORE UPDATE ON ai_match_results
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════════════════════
-- RLS Policies (org-scoped, 4-policy pattern)
-- ══════════════════════════════════════════════════════════════════════════════

ALTER TABLE ai_match_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "match_results_select" ON ai_match_results FOR SELECT
  USING (organization_id = get_user_org_id());
CREATE POLICY "match_results_insert" ON ai_match_results FOR INSERT
  WITH CHECK (organization_id = get_user_org_id());
CREATE POLICY "match_results_update" ON ai_match_results FOR UPDATE
  USING (organization_id = get_user_org_id())
  WITH CHECK (organization_id = get_user_org_id());
CREATE POLICY "match_results_delete" ON ai_match_results FOR DELETE
  USING (organization_id = get_user_org_id());

-- ══════════════════════════════════════════════════════════════════════════════
-- Add match_weights to job_requisitions (configurable per JR)
-- ══════════════════════════════════════════════════════════════════════════════

ALTER TABLE job_requisitions
  ADD COLUMN IF NOT EXISTS match_weights JSONB DEFAULT '{"tech": 40, "experience": 25, "location": 15, "skills": 20}';

-- ══════════════════════════════════════════════════════════════════════════════
-- Extend activity_log to support ai_matched events
-- ══════════════════════════════════════════════════════════════════════════════

ALTER TABLE activity_log DROP CONSTRAINT IF EXISTS activity_log_event_type_check;
ALTER TABLE activity_log ADD CONSTRAINT activity_log_event_type_check
  CHECK (event_type IN (
    'created', 'status_changed', 'field_changed',
    'interview_added', 'interview_updated', 'resume_uploaded',
    'email_sent', 'ai_matched'
  ));
