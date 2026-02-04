-- Candidate Communications: Track all outreach emails sent to candidates

-- ══════════════════════════════════════════════════════════════════════════════
-- Table: candidate_communications
-- ══════════════════════════════════════════════════════════════════════════════

CREATE TABLE candidate_communications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,

  template_id UUID REFERENCES email_templates(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  recipient_email TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'sent'
    CHECK (status IN ('draft', 'sent', 'delivered', 'opened', 'bounced', 'failed')),
  resend_message_id TEXT,

  sent_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  sent_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_comms_candidate ON candidate_communications(candidate_id, created_at DESC);
CREATE INDEX idx_comms_org ON candidate_communications(organization_id, created_at DESC);
CREATE INDEX idx_comms_sent_by ON candidate_communications(sent_by, created_at DESC);

CREATE TRIGGER handle_updated_at BEFORE UPDATE ON candidate_communications
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════════════════════
-- RLS Policies (org-scoped, 4-policy pattern)
-- ══════════════════════════════════════════════════════════════════════════════

ALTER TABLE candidate_communications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "comms_select" ON candidate_communications FOR SELECT
  USING (organization_id = get_user_org_id());
CREATE POLICY "comms_insert" ON candidate_communications FOR INSERT
  WITH CHECK (organization_id = get_user_org_id());
CREATE POLICY "comms_update" ON candidate_communications FOR UPDATE
  USING (organization_id = get_user_org_id())
  WITH CHECK (organization_id = get_user_org_id());
CREATE POLICY "comms_delete" ON candidate_communications FOR DELETE
  USING (organization_id = get_user_org_id());

-- ══════════════════════════════════════════════════════════════════════════════
-- Extend activity_log to support email_sent events
-- ══════════════════════════════════════════════════════════════════════════════

ALTER TABLE activity_log DROP CONSTRAINT IF EXISTS activity_log_event_type_check;
ALTER TABLE activity_log ADD CONSTRAINT activity_log_event_type_check
  CHECK (event_type IN (
    'created', 'status_changed', 'field_changed',
    'interview_added', 'interview_updated', 'resume_uploaded',
    'email_sent'
  ));
