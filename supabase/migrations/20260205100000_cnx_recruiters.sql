-- CNX Recruiters: managed entity for Concentrix recruiter contacts
-- These are external (CNX-side) recruiters that AFL recruiters interface with daily.

-- ══════════════════════════════════════════════════════════════════════════════
-- Table: cnx_recruiters
-- ══════════════════════════════════════════════════════════════════════════════

CREATE TABLE cnx_recruiters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT get_user_org_id() REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_cnx_recruiters_org ON cnx_recruiters(organization_id);
CREATE INDEX idx_cnx_recruiters_status ON cnx_recruiters(organization_id, status);

CREATE TRIGGER handle_updated_at BEFORE UPDATE ON cnx_recruiters
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════════════════════
-- RLS Policies (org-scoped, 4-policy pattern)
-- ══════════════════════════════════════════════════════════════════════════════

ALTER TABLE cnx_recruiters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cnx_recruiters_select" ON cnx_recruiters FOR SELECT
  USING (organization_id = get_user_org_id());
CREATE POLICY "cnx_recruiters_insert" ON cnx_recruiters FOR INSERT
  WITH CHECK (organization_id = get_user_org_id());
CREATE POLICY "cnx_recruiters_update" ON cnx_recruiters FOR UPDATE
  USING (organization_id = get_user_org_id())
  WITH CHECK (organization_id = get_user_org_id());
CREATE POLICY "cnx_recruiters_delete" ON cnx_recruiters FOR DELETE
  USING (organization_id = get_user_org_id());

-- ══════════════════════════════════════════════════════════════════════════════
-- Add cnx_recruiter_id FK to job_requisitions
-- ══════════════════════════════════════════════════════════════════════════════

ALTER TABLE job_requisitions
  ADD COLUMN IF NOT EXISTS cnx_recruiter_id UUID REFERENCES cnx_recruiters(id) ON DELETE SET NULL;
