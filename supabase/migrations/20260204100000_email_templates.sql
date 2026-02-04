-- Email Templates: Recruiter-managed outreach templates
-- Supports variable placeholders: {{candidate_name}}, {{position}}, {{company}}, {{recruiter_name}}

-- ══════════════════════════════════════════════════════════════════════════════
-- Table: email_templates
-- ══════════════════════════════════════════════════════════════════════════════

CREATE TABLE email_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general'
    CHECK (category IN ('screening', 'rejection', 'interview', 'offer', 'follow_up', 'general')),

  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  is_default BOOLEAN NOT NULL DEFAULT false,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_email_templates_org ON email_templates(organization_id);
CREATE INDEX idx_email_templates_category ON email_templates(organization_id, category);

CREATE TRIGGER handle_updated_at BEFORE UPDATE ON email_templates
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════════════════════
-- RLS Policies (org-scoped, 4-policy pattern)
-- ══════════════════════════════════════════════════════════════════════════════

ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "email_templates_select" ON email_templates FOR SELECT
  USING (organization_id = get_user_org_id());
CREATE POLICY "email_templates_insert" ON email_templates FOR INSERT
  WITH CHECK (organization_id = get_user_org_id());
CREATE POLICY "email_templates_update" ON email_templates FOR UPDATE
  USING (organization_id = get_user_org_id())
  WITH CHECK (organization_id = get_user_org_id());
CREATE POLICY "email_templates_delete" ON email_templates FOR DELETE
  USING (organization_id = get_user_org_id());

-- ══════════════════════════════════════════════════════════════════════════════
-- Seed: 4 default templates
-- ══════════════════════════════════════════════════════════════════════════════

INSERT INTO email_templates (organization_id, name, subject, body, category, is_default)
SELECT
  org.id,
  t.name,
  t.subject,
  t.body,
  t.category,
  true
FROM (SELECT id FROM organizations LIMIT 1) org
CROSS JOIN (
  VALUES
    (
      'Screening Invitation',
      'Screening Call — {{position}} at {{company}}',
      E'Hi {{candidate_name}},\n\nThank you for your interest in the {{position}} role at {{company}}.\n\nWe''d like to schedule a quick screening call to learn more about your experience. Would any of the following slots work for you?\n\n[Please suggest 2-3 time slots]\n\nLooking forward to connecting!\n\nBest regards,\n{{recruiter_name}}',
      'screening'
    ),
    (
      'Rejection — Post Screening',
      'Update on Your Application — {{position}}',
      E'Hi {{candidate_name}},\n\nThank you for taking the time to speak with us about the {{position}} role at {{company}}.\n\nAfter careful consideration, we''ve decided to move forward with other candidates whose experience more closely aligns with the current requirements.\n\nWe truly appreciate your interest and encourage you to apply for future opportunities with us.\n\nWishing you the very best,\n{{recruiter_name}}',
      'rejection'
    ),
    (
      'Interview Confirmation',
      'Interview Scheduled — {{position}} at {{company}}',
      E'Hi {{candidate_name}},\n\nGreat news! Your interview for the {{position}} role at {{company}} has been scheduled.\n\nDate: [Date]\nTime: [Time]\nFormat: [Video Call / In-Person]\nInterviewer: [Name]\n\nPlease confirm your availability by replying to this email.\n\nBest regards,\n{{recruiter_name}}',
      'interview'
    ),
    (
      'Offer Congratulations',
      'Congratulations! Offer for {{position}} at {{company}}',
      E'Hi {{candidate_name}},\n\nWe are thrilled to inform you that {{company}} would like to extend an offer for the {{position}} role!\n\nPlease find the offer details attached. We''d appreciate your response within [X business days].\n\nFeel free to reach out if you have any questions.\n\nCongratulations once again!\n\nBest regards,\n{{recruiter_name}}',
      'offer'
    )
) AS t(name, subject, body, category);
