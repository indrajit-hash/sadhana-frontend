-- Add published_on_website flag to job_requisitions
-- Controls visibility on the public airful.work/careers page
ALTER TABLE public.job_requisitions
  ADD COLUMN IF NOT EXISTS published_on_website boolean DEFAULT false;

-- Partial index for efficient public site queries
CREATE INDEX IF NOT EXISTS idx_jr_published
  ON public.job_requisitions (published_on_website)
  WHERE published_on_website = true;
