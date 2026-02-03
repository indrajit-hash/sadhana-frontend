-- Activity Log: Track candidate and JR journey through Sadhana
-- Hybrid approach: triggers for field changes, app-level for cross-table events

-- ══════════════════════════════════════════════════════════════════════════════
-- Table: activity_log
-- ══════════════════════════════════════════════════════════════════════════════

CREATE TABLE activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Polymorphic reference to entity
  entity_type TEXT NOT NULL CHECK (entity_type IN ('candidate', 'job_requisition')),
  entity_id UUID NOT NULL,

  -- Event details
  event_type TEXT NOT NULL CHECK (event_type IN (
    'created', 'status_changed', 'field_changed',
    'interview_added', 'interview_updated', 'resume_uploaded'
  )),
  field_name TEXT,           -- NULL for 'created', 'interview_added', etc.
  old_value TEXT,            -- Previous value (NULL for 'created')
  new_value TEXT,            -- New value

  -- Who & when
  actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,  -- NULL for system/migration
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for fast lookup
CREATE INDEX idx_activity_entity ON activity_log(entity_type, entity_id, created_at DESC);
CREATE INDEX idx_activity_org ON activity_log(organization_id, created_at DESC);

-- ══════════════════════════════════════════════════════════════════════════════
-- RLS Policies
-- ══════════════════════════════════════════════════════════════════════════════

ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

-- Read: org members can view their org's activity
CREATE POLICY "Org members can view activity"
  ON activity_log FOR SELECT
  USING (organization_id IN (
    SELECT organization_id FROM profiles WHERE id = auth.uid()
  ));

-- Insert: org members can log activity (for app-level logging)
CREATE POLICY "Org members can log activity"
  ON activity_log FOR INSERT
  WITH CHECK (organization_id IN (
    SELECT organization_id FROM profiles WHERE id = auth.uid()
  ));

-- No UPDATE or DELETE policies — activity log is append-only

-- ══════════════════════════════════════════════════════════════════════════════
-- Trigger: log_candidate_changes
-- Tracks: general_status, sourcer_id, suitable_for_jr, resume_url
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION log_candidate_changes()
RETURNS TRIGGER AS $$
DECLARE
  tracked_fields TEXT[] := ARRAY['general_status', 'sourcer_id', 'suitable_for_jr', 'resume_url'];
  field TEXT;
  old_val TEXT;
  new_val TEXT;
  evt_type TEXT;
BEGIN
  FOREACH field IN ARRAY tracked_fields LOOP
    EXECUTE format('SELECT ($1).%I::TEXT, ($2).%I::TEXT', field, field)
      INTO old_val, new_val USING OLD, NEW;

    IF old_val IS DISTINCT FROM new_val THEN
      -- Determine event type
      IF field = 'general_status' THEN
        evt_type := 'status_changed';
      ELSIF field = 'resume_url' AND old_val IS NULL AND new_val IS NOT NULL THEN
        evt_type := 'resume_uploaded';
      ELSE
        evt_type := 'field_changed';
      END IF;

      INSERT INTO activity_log (
        organization_id, entity_type, entity_id,
        event_type, field_name, old_value, new_value, actor_id
      ) VALUES (
        NEW.organization_id, 'candidate', NEW.id,
        evt_type, field, old_val, new_val,
        NULLIF(current_setting('app.current_user_id', true), '')::UUID
      );
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_candidate_activity
  AFTER UPDATE ON candidates
  FOR EACH ROW EXECUTE FUNCTION log_candidate_changes();

-- ══════════════════════════════════════════════════════════════════════════════
-- Trigger: log_jr_changes
-- Tracks: jr_status, client_id, end_user_client_id, jr_lead_id, priority,
--         published_on_website, actual_closure_date
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION log_jr_changes()
RETURNS TRIGGER AS $$
DECLARE
  tracked_fields TEXT[] := ARRAY[
    'jr_status', 'client_id', 'end_user_client_id', 'jr_lead_id',
    'priority', 'published_on_website', 'actual_closure_date'
  ];
  field TEXT;
  old_val TEXT;
  new_val TEXT;
  evt_type TEXT;
BEGIN
  FOREACH field IN ARRAY tracked_fields LOOP
    EXECUTE format('SELECT ($1).%I::TEXT, ($2).%I::TEXT', field, field)
      INTO old_val, new_val USING OLD, NEW;

    IF old_val IS DISTINCT FROM new_val THEN
      -- Determine event type
      IF field = 'jr_status' THEN
        evt_type := 'status_changed';
      ELSE
        evt_type := 'field_changed';
      END IF;

      INSERT INTO activity_log (
        organization_id, entity_type, entity_id,
        event_type, field_name, old_value, new_value, actor_id
      ) VALUES (
        NEW.organization_id, 'job_requisition', NEW.id,
        evt_type, field, old_val, new_val,
        NULLIF(current_setting('app.current_user_id', true), '')::UUID
      );
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_jr_activity
  AFTER UPDATE ON job_requisitions
  FOR EACH ROW EXECUTE FUNCTION log_jr_changes();

-- ══════════════════════════════════════════════════════════════════════════════
-- Backfill: Create 'created' events for all existing records
-- ══════════════════════════════════════════════════════════════════════════════

-- Backfill candidates
INSERT INTO activity_log (organization_id, entity_type, entity_id, event_type, created_at)
SELECT organization_id, 'candidate', id, 'created', created_at
FROM candidates
WHERE organization_id IS NOT NULL;

-- Backfill job requisitions
INSERT INTO activity_log (organization_id, entity_type, entity_id, event_type, created_at)
SELECT organization_id, 'job_requisition', id, 'created', created_at
FROM job_requisitions
WHERE organization_id IS NOT NULL;
