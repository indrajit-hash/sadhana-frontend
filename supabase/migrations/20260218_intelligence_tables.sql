-- ═══════════════════════════════════════════
-- Market Intelligence — aggregated data from multiple scrapers
-- ═══════════════════════════════════════════
CREATE TABLE market_intelligence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN (
    'tech_demand',
    'salary_range',
    'hiring_velocity',
    'remote_index',
    'skill_gap',
    'market_pulse',
    'tech_trend',
    'salary_benchmark'
  )),
  data JSONB NOT NULL,
  region TEXT,
  role_category TEXT,
  source TEXT NOT NULL,
  collected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ
);

CREATE INDEX idx_mi_category ON market_intelligence(category, collected_at DESC);
CREATE INDEX idx_mi_role ON market_intelligence(role_category, category);
CREATE INDEX idx_mi_source ON market_intelligence(source, collected_at DESC);
CREATE INDEX idx_mi_region ON market_intelligence(region, category);
CREATE INDEX idx_mi_expires ON market_intelligence(expires_at) WHERE expires_at IS NOT NULL;

ALTER TABLE market_intelligence ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read market intelligence"
  ON market_intelligence FOR SELECT USING (true);

-- ═══════════════════════════════════════════
-- Candidate Insights — personalized cards per candidate
-- ═══════════════════════════════════════════
CREATE TABLE candidate_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  insight_type TEXT NOT NULL CHECK (insight_type IN (
    'demand_trend', 'skill_gap', 'salary_benchmark',
    'hiring_velocity', 'remote_opportunity', 'profile_tip',
    'tech_trend', 'market_comparison'
  )),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  cta_label TEXT,
  cta_url TEXT,
  relevance_score FLOAT,
  data_refs JSONB,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours'),
  seen_at TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ
);

CREATE INDEX idx_ci_candidate ON candidate_insights(candidate_id, generated_at DESC);
CREATE INDEX idx_ci_expires ON candidate_insights(expires_at);

ALTER TABLE candidate_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidates can view own insights"
  ON candidate_insights FOR SELECT
  USING (
    candidate_id IN (
      SELECT id FROM candidates WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Org members can view candidate insights"
  ON candidate_insights FOR SELECT
  USING (
    candidate_id IN (
      SELECT c.id FROM candidates c
      JOIN profiles p ON p.organization_id = c.organization_id
      WHERE p.id = auth.uid()
    )
  );
