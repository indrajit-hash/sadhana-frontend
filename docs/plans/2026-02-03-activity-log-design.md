# Activity Log Feature Design

**Date:** 2026-02-03
**Status:** Implemented

## Overview

Add activity/audit logging to track the journey of candidates and JRs through Sadhana. Shows state changes, key field modifications, and who did what and when.

## Requirements

### Tracked Events

**Candidates:**
- Status changes (`general_status`)
- Sourcer assignment (`sourcer_id`)
- JR tagging (`suitable_for_jr`)
- Interview added/updated
- Resume uploaded
- Creation

**Job Requisitions:**
- Status changes (`jr_status`)
- Client/End User Client changes
- JR Lead assignment (`jr_lead_id`)
- Priority changes
- Published on website toggle
- Closure date set
- Creation

### UI

- Collapsible "Activity" section on both Candidate and JR detail pages
- Chronological timeline with most recent first
- Shows: event description, actor name, timestamp, time since previous event
- Consistent with existing Interviews section pattern

## Database Schema

```sql
CREATE TABLE activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),

  -- Polymorphic reference to entity
  entity_type TEXT NOT NULL CHECK (entity_type IN ('candidate', 'job_requisition')),
  entity_id UUID NOT NULL,

  -- Event details
  event_type TEXT NOT NULL,  -- 'created', 'status_changed', 'field_changed', etc.
  field_name TEXT,           -- NULL for 'created', 'interview_added'
  old_value TEXT,
  new_value TEXT,

  -- Who & when
  actor_id UUID REFERENCES profiles(id),  -- NULL for system/migration events
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- For "time in state" calculations
  previous_event_id UUID REFERENCES activity_log(id)
);

CREATE INDEX idx_activity_entity ON activity_log(entity_type, entity_id, created_at DESC);
CREATE INDEX idx_activity_org ON activity_log(organization_id, created_at DESC);
```

### Event Types

| Event Type | Description |
|------------|-------------|
| `created` | Entity was created |
| `status_changed` | `general_status` or `jr_status` changed |
| `field_changed` | Key field was modified |
| `interview_added` | New interview record created |
| `interview_updated` | Interview record modified |
| `resume_uploaded` | Resume file uploaded |

## Capture Mechanism

**Hybrid approach:**

1. **Database triggers** for field changes on main tables (candidates, job_requisitions)
2. **Application-level logging** for cross-table events (interviews, resume uploads)

### Trigger for Candidates

```sql
CREATE OR REPLACE FUNCTION log_candidate_changes()
RETURNS TRIGGER AS $$
DECLARE
  tracked_fields TEXT[] := ARRAY['general_status', 'sourcer_id', 'suitable_for_jr', 'resume_url'];
  field TEXT;
  old_val TEXT;
  new_val TEXT;
BEGIN
  FOREACH field IN ARRAY tracked_fields LOOP
    EXECUTE format('SELECT ($1).%I::TEXT, ($2).%I::TEXT', field, field)
      INTO old_val, new_val USING OLD, NEW;

    IF old_val IS DISTINCT FROM new_val THEN
      INSERT INTO activity_log (
        organization_id, entity_type, entity_id,
        event_type, field_name, old_value, new_value, actor_id
      ) VALUES (
        NEW.organization_id, 'candidate', NEW.id,
        CASE WHEN field = 'general_status' THEN 'status_changed' ELSE 'field_changed' END,
        field, old_val, new_val,
        NULLIF(current_setting('app.current_user_id', true), '')::UUID
      );
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_candidate_activity
  AFTER UPDATE ON candidates
  FOR EACH ROW EXECUTE FUNCTION log_candidate_changes();
```

### Trigger for JRs

Similar trigger tracking: `jr_status`, `client_id`, `end_user_client_id`, `jr_lead_id`, `priority`, `published_on_website`, `actual_closure_date`.

### Application-Level Helper

```typescript
// src/lib/activity-log.ts
export async function logActivity(
  entityType: "candidate" | "job_requisition",
  entityId: string,
  eventType: string,
  options?: {
    fieldName?: string;
    oldValue?: string;
    newValue?: string;
    actorId?: string;
    organizationId?: string;
  }
)
```

## Frontend Component

**ActivityTimeline** (`src/components/activity-timeline.tsx`):

- Collapsible section with event count in header
- Timeline view with dots (● for events, ○ for creation)
- Human-readable event descriptions
- Relative timestamps with hover for absolute
- "Time since previous" for status changes
- Actor name or "System" for automated events

## RLS Policies

```sql
-- Read: org members can view their org's activity
CREATE POLICY "Org members can view activity"
  ON activity_log FOR SELECT
  USING (organization_id IN (
    SELECT organization_id FROM profiles WHERE id = auth.uid()
  ));

-- Insert: org members can log activity
CREATE POLICY "Org members can log activity"
  ON activity_log FOR INSERT
  WITH CHECK (organization_id IN (
    SELECT organization_id FROM profiles WHERE id = auth.uid()
  ));

-- No UPDATE or DELETE — activity log is append-only
```

## Data Migration

Backfill creation events from existing `created_at` timestamps:

```sql
-- Candidates (~26K)
INSERT INTO activity_log (organization_id, entity_type, entity_id, event_type, created_at)
SELECT organization_id, 'candidate', id, 'created', created_at
FROM candidates;

-- JRs (~650)
INSERT INTO activity_log (organization_id, entity_type, entity_id, event_type, created_at)
SELECT organization_id, 'job_requisition', id, 'created', created_at
FROM job_requisitions;
```

## Implementation Order

1. Create `activity_log` table with indexes
2. Add RLS policies
3. Create trigger functions and triggers
4. Run backfill migration
5. Create `logActivity` helper function
6. Add logging calls to interview and resume upload flows
7. Build `ActivityTimeline` component
8. Add section to candidate detail page
9. Add section to JR detail page
10. Test end-to-end
