-- External Jobs: Aggregated job listings from third-party APIs
-- No org-scoping — this is publicly readable data written by server cron only.

CREATE TABLE external_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  source TEXT NOT NULL CHECK (source IN ('remoteok','jobicy','arbeitnow','hn_whoishiring')),
  source_id TEXT NOT NULL,
  source_url TEXT,
  UNIQUE (source, source_id),

  title TEXT NOT NULL,
  company TEXT,
  company_logo_url TEXT,
  description TEXT,
  description_plain TEXT,

  location TEXT,
  is_remote BOOLEAN NOT NULL DEFAULT false,
  job_type TEXT,

  tags TEXT[],
  category TEXT,
  experience_level TEXT,

  salary_min INTEGER,
  salary_max INTEGER,
  salary_currency TEXT DEFAULT 'USD',

  apply_url TEXT,
  posted_at TIMESTAMPTZ,
  scraped_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ext_jobs_active ON external_jobs (is_active, posted_at DESC) WHERE is_active = true;
CREATE INDEX idx_ext_jobs_source ON external_jobs (source);
CREATE INDEX idx_ext_jobs_tags ON external_jobs USING GIN (tags);

CREATE TRIGGER handle_updated_at BEFORE UPDATE ON external_jobs
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

ALTER TABLE external_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "external_jobs_public_read" ON external_jobs FOR SELECT USING (true);

CREATE OR REPLACE FUNCTION expire_old_external_jobs() RETURNS void AS $$
BEGIN
  UPDATE external_jobs SET is_active = false, updated_at = now()
  WHERE is_active = true AND (
    (expires_at IS NOT NULL AND expires_at < now())
    OR (posted_at IS NOT NULL AND posted_at < now() - INTERVAL '60 days')
    OR (posted_at IS NULL AND scraped_at < now() - INTERVAL '45 days')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
