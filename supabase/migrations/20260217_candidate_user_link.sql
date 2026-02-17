-- Migration: Link candidates table to auth users for portal self-edit
-- Adds user_id column, backfills by email, adds RLS for candidate self-access,
-- and creates an auto-link trigger for new signups.

-- ═══════════════════════════════════════════
-- 1. Add user_id column + unique partial index
-- ═══════════════════════════════════════════
ALTER TABLE public.candidates ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
CREATE UNIQUE INDEX IF NOT EXISTS candidates_user_id_idx ON public.candidates(user_id) WHERE user_id IS NOT NULL;

-- ═══════════════════════════════════════════
-- 2. Backfill: match existing candidates to auth users by email
-- ═══════════════════════════════════════════
UPDATE public.candidates c
SET user_id = u.id
FROM auth.users u
WHERE c.email = u.email AND c.user_id IS NULL;

-- ═══════════════════════════════════════════
-- 3. RLS: candidates can read/update their own record
--    (additive to existing org-scoped policies)
-- ═══════════════════════════════════════════
CREATE POLICY "Candidates can view own record"
  ON public.candidates FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Candidates can update own record"
  ON public.candidates FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ═══════════════════════════════════════════
-- 4. Auto-link trigger: when a new auth user signs up,
--    link their candidate record (if one exists) by email
-- ═══════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.link_candidate_on_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.candidates
  SET user_id = NEW.id
  WHERE email = NEW.email AND user_id IS NULL;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_link_candidate
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.link_candidate_on_signup();
