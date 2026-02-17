-- Communication Events: granular tracking for Resend webhook events
-- (opens, clicks, bounces, deliveries, etc.)

CREATE TABLE communication_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  communication_id UUID NOT NULL REFERENCES candidate_communications(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL
    CHECK (event_type IN (
      'sent', 'delivered', 'opened', 'clicked', 'bounced', 'failed', 'complained'
    )),
  metadata JSONB DEFAULT '{}',
  occurred_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Per-email event lookup
CREATE INDEX idx_comm_events_comm_id
  ON communication_events(communication_id, occurred_at DESC);

-- Aggregate analytics by event type
CREATE INDEX idx_comm_events_type
  ON communication_events(event_type, occurred_at DESC);

-- Fast webhook lookups by Resend message ID (was missing)
CREATE INDEX idx_comms_resend_msg_id
  ON candidate_communications(resend_message_id)
  WHERE resend_message_id IS NOT NULL;

-- RLS
ALTER TABLE communication_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "comm_events_select" ON communication_events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM candidate_communications cc
      WHERE cc.id = communication_events.communication_id
        AND cc.organization_id = get_user_org_id()
    )
  );
-- No insert/update/delete policies: webhook uses admin client (bypasses RLS)
