-- Comments & In-App Notifications
-- Flat commenting on candidates and JRs, with a notification system.

-- ══════════════════════════════════════════════════════════════════════════════
-- Table: comments
-- ══════════════════════════════════════════════════════════════════════════════

CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT get_user_org_id() REFERENCES organizations(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('candidate', 'job_requisition')),
  entity_id UUID NOT NULL,
  body TEXT NOT NULL,
  author_id UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_comments_entity ON comments(entity_type, entity_id);
CREATE INDEX idx_comments_org ON comments(organization_id);

CREATE TRIGGER handle_updated_at BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- RLS (org-scoped read, author-scoped write)
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "comments_select" ON comments FOR SELECT
  USING (organization_id = get_user_org_id());

CREATE POLICY "comments_insert" ON comments FOR INSERT
  WITH CHECK (organization_id = get_user_org_id());

CREATE POLICY "comments_update" ON comments FOR UPDATE
  USING (organization_id = get_user_org_id() AND author_id = auth.uid())
  WITH CHECK (organization_id = get_user_org_id());

CREATE POLICY "comments_delete" ON comments FOR DELETE
  USING (organization_id = get_user_org_id() AND author_id = auth.uid());

-- ══════════════════════════════════════════════════════════════════════════════
-- Table: notifications
-- ══════════════════════════════════════════════════════════════════════════════

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT get_user_org_id() REFERENCES organizations(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES profiles(id),
  type TEXT NOT NULL CHECK (type IN ('comment')),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('candidate', 'job_requisition')),
  entity_id UUID NOT NULL,
  comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  actor_id UUID NOT NULL REFERENCES profiles(id),
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_recipient ON notifications(recipient_id, read);
CREATE INDEX idx_notifications_org ON notifications(organization_id);

-- RLS: users see only their own notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications_select" ON notifications FOR SELECT
  USING (recipient_id = auth.uid());

CREATE POLICY "notifications_insert" ON notifications FOR INSERT
  WITH CHECK (organization_id = get_user_org_id());

CREATE POLICY "notifications_update" ON notifications FOR UPDATE
  USING (recipient_id = auth.uid());
