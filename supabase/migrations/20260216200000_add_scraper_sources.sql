-- Add remotive and himalayas as valid job sources
ALTER TABLE external_jobs DROP CONSTRAINT IF EXISTS external_jobs_source_check;
ALTER TABLE external_jobs ADD CONSTRAINT external_jobs_source_check
  CHECK (source IN ('remoteok','jobicy','arbeitnow','hn_whoishiring','remotive','himalayas'));
