-- Add outreach_status column to candidates for tracking email outreach state

ALTER TABLE candidates
  ADD COLUMN IF NOT EXISTS outreach_status TEXT DEFAULT NULL
    CHECK (outreach_status IS NULL OR outreach_status IN (
      'not_contacted', 'email_sent', 'follow_up_sent', 'responded', 'no_response'
    ));

CREATE INDEX idx_candidates_outreach ON candidates(outreach_status)
  WHERE outreach_status IS NOT NULL;
