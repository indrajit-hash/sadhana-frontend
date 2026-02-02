-- Migration: Interview Module
-- Creates interviews table for structured multi-interview tracking
-- Migrates existing general_interview_score + jr_specific_interview_score data

-- ═══════════════════════════════════════════
-- 1. Create interviews table
-- ═══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.interviews (
  id                uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id   uuid NOT NULL REFERENCES public.organizations(id),
  candidate_id      uuid NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  job_requisition_id uuid REFERENCES public.job_requisitions(id) ON DELETE SET NULL,

  -- Type & scheduling
  interview_type    text NOT NULL DEFAULT 'general_screening'
    CHECK (interview_type IN ('general_screening', 'technical', 'client', 'culture_screen')),
  interview_date    date,
  date_raw          text,

  -- Interviewer
  interviewer_id    uuid REFERENCES public.team_members(id),
  interviewer_name  text,

  -- Scores (1–5 scale)
  attitude_score    smallint CHECK (attitude_score BETWEEN 1 AND 5),
  comms_score       smallint CHECK (comms_score BETWEEN 1 AND 5),
  technical_score   smallint CHECK (technical_score BETWEEN 1 AND 5),

  -- Screening checks
  notice_period_check  text,
  salary_range_check   text,
  job_offer_in_hand    text,
  doj_if_offer         text,
  reason_for_change    text,

  -- Feedback
  qualitative_feedback   text,
  jr_qualification_notes text,
  recording_url          text,

  -- Metadata
  created_at  timestamptz DEFAULT now() NOT NULL,
  updated_at  timestamptz DEFAULT now() NOT NULL
);

-- Indexes
CREATE INDEX idx_interviews_candidate ON public.interviews(candidate_id);
CREATE INDEX idx_interviews_org ON public.interviews(organization_id);
CREATE INDEX idx_interviews_jr ON public.interviews(job_requisition_id)
  WHERE job_requisition_id IS NOT NULL;

-- Reuse existing updated_at trigger function
CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.interviews
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ═══════════════════════════════════════════
-- 2. RLS (org-scoped, 4-policy pattern)
-- ═══════════════════════════════════════════
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "interviews_select" ON public.interviews FOR SELECT
  USING (organization_id = public.get_user_org_id());
CREATE POLICY "interviews_insert" ON public.interviews FOR INSERT
  WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "interviews_update" ON public.interviews FOR UPDATE
  USING (organization_id = public.get_user_org_id())
  WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "interviews_delete" ON public.interviews FOR DELETE
  USING (organization_id = public.get_user_org_id());

-- ═══════════════════════════════════════════
-- 3. Migrate general_interview_score data
-- ═══════════════════════════════════════════
-- Template format:
--   Date: VALUE
--   Interviewer: VALUE
--   Attitude: N/5
--   Comms: N/5
--   Technical: N/5
--   Notice Period Check: VALUE
--   Salary Range Check: VALUE
--   Job offer in Hand: VALUE
--   DOJ (if offer in hand): VALUE
--   Reason for Job Change: VALUE
--   Qualitative Feedback: VALUE

INSERT INTO public.interviews (
  organization_id,
  candidate_id,
  interview_type,
  date_raw,
  interviewer_name,
  interviewer_id,
  attitude_score,
  comms_score,
  technical_score,
  notice_period_check,
  salary_range_check,
  job_offer_in_hand,
  doj_if_offer,
  reason_for_change,
  qualitative_feedback,
  jr_qualification_notes,
  recording_url
)
SELECT
  c.organization_id,
  c.id AS candidate_id,
  'general_screening',

  -- Extract date text (between "Date: " and next newline)
  NULLIF(TRIM(substring(c.general_interview_score from 'Date:\s*([^\n]*)')), ''),

  -- Extract interviewer name
  NULLIF(TRIM(substring(c.general_interview_score from 'Interviewer:\s*([^\n]*)')), ''),

  -- Match interviewer to team_member by name (case-insensitive)
  tm.id,

  -- Extract attitude score (number before /5)
  CAST(NULLIF(TRIM(substring(c.general_interview_score from 'Attitude:\s*(\d+)\s*/5')), '') AS smallint),

  -- Extract comms score
  CAST(NULLIF(TRIM(substring(c.general_interview_score from 'Comms:\s*(\d+)\s*/5')), '') AS smallint),

  -- Extract technical score
  CAST(NULLIF(TRIM(substring(c.general_interview_score from 'Technical:\s*(\d+)\s*/5')), '') AS smallint),

  -- Extract check fields (full value after the label, preserving notes)
  NULLIF(TRIM(substring(c.general_interview_score from 'Notice Period Check:\s*([^\n]*)')), ''),
  NULLIF(TRIM(substring(c.general_interview_score from 'Salary Range Check:\s*([^\n]*)')), ''),
  NULLIF(TRIM(substring(c.general_interview_score from 'Job offer in Hand:\s*([^\n]*)')), ''),
  NULLIF(TRIM(substring(c.general_interview_score from 'DOJ \(if offer in hand\):\s*([^\n]*)')), ''),
  NULLIF(TRIM(substring(c.general_interview_score from 'Reason for Job Change:\s*([^\n]*)')), ''),

  -- Extract qualitative feedback (everything after "Qualitative Feedback:")
  NULLIF(TRIM(substring(c.general_interview_score from 'Qualitative Feedback:\s*(.*)')), ''),

  -- Merge jr_specific_interview_score as qualification notes
  NULLIF(TRIM(c.jr_specific_interview_score), ''),

  -- Preserve recording URL
  c.interview_recording_url

FROM public.candidates c
LEFT JOIN public.team_members tm
  ON LOWER(TRIM(substring(c.general_interview_score from 'Interviewer:\s*([^\n]*)'))) = LOWER(TRIM(COALESCE(tm.first_name, '') || ' ' || COALESCE(tm.last_name, '')))
  AND tm.organization_id = c.organization_id
WHERE c.general_interview_score IS NOT NULL
  -- Skip empty templates: require at least one real field filled in
  AND (
    TRIM(substring(c.general_interview_score from 'Date:\s*([^\n]*)')) <> ''
    OR TRIM(substring(c.general_interview_score from 'Interviewer:\s*([^\n]*)')) <> ''
    OR c.general_interview_score ~ 'Attitude:\s*\d+\s*/5'
    OR c.general_interview_score ~ 'Comms:\s*\d+\s*/5'
    OR c.general_interview_score ~ 'Technical:\s*\d+\s*/5'
    OR TRIM(substring(c.general_interview_score from 'Notice Period Check:\s*([^\n]*)')) NOT IN ('', 'Yes/No')
    OR TRIM(substring(c.general_interview_score from 'Salary Range Check:\s*([^\n]*)')) NOT IN ('', 'Yes/No')
    OR TRIM(substring(c.general_interview_score from 'Job offer in Hand:\s*([^\n]*)')) NOT IN ('', 'Yes/No')
    OR TRIM(substring(c.general_interview_score from 'DOJ \(if offer in hand\):\s*([^\n]*)')) <> ''
    OR TRIM(substring(c.general_interview_score from 'Reason for Job Change:\s*([^\n]*)')) <> ''
    OR TRIM(substring(c.general_interview_score from 'Qualitative Feedback:\s*(.*)')) <> ''
    OR c.jr_specific_interview_score IS NOT NULL
    OR c.interview_recording_url IS NOT NULL
  );

-- ═══════════════════════════════════════════
-- 4. Migrate jr_specific_interview_score only
--    (candidates without general_interview_score)
-- ═══════════════════════════════════════════
INSERT INTO public.interviews (
  organization_id,
  candidate_id,
  interview_type,
  jr_qualification_notes
)
SELECT
  c.organization_id,
  c.id,
  'general_screening',
  TRIM(c.jr_specific_interview_score)
FROM public.candidates c
WHERE c.jr_specific_interview_score IS NOT NULL
  AND TRIM(c.jr_specific_interview_score) <> ''
  AND c.general_interview_score IS NULL;
