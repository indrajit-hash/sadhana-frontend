-- Migration: Role-Based Access Control (RBAC)
-- Adds manager, recruiter, candidate roles
-- Creates auto-profile trigger for new auth users
-- Updates profiles RLS for admin/owner access

-- ═══════════════════════════════════════════
-- 1. Migrate existing 'member' users to 'recruiter'
--    and expand roles CHECK constraint
-- ═══════════════════════════════════════════
ALTER TABLE public.profiles DROP CONSTRAINT profiles_role_check;
UPDATE public.profiles SET role = 'recruiter' WHERE role = 'member';
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('owner', 'admin', 'manager', 'recruiter', 'candidate'));

-- ═══════════════════════════════════════════
-- 2. Helper: get current user's role
-- ═══════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$;

-- ═══════════════════════════════════════════
-- 3. Auto-profile trigger on auth.users INSERT
-- ═══════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  org_id uuid;
  tm_id uuid;
  new_role text;
  new_user_type text;
BEGIN
  -- Internal users (@airful.io) get recruiter role
  -- All others get candidate role (Phase 2 portal)
  IF NEW.email LIKE '%@airful.io' THEN
    new_role := 'recruiter';
    new_user_type := 'internal';
  ELSE
    new_role := 'candidate';
    new_user_type := 'candidate';
  END IF;

  SELECT id INTO org_id FROM public.organizations LIMIT 1;
  IF org_id IS NULL THEN RETURN NEW; END IF;

  -- Try to match existing team_member by email
  SELECT id INTO tm_id FROM public.team_members
    WHERE work_email = NEW.email AND organization_id = org_id;

  INSERT INTO public.profiles (id, organization_id, team_member_id, role, user_type, display_name)
  VALUES (
    NEW.id,
    org_id,
    tm_id,
    new_role,
    new_user_type,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ═══════════════════════════════════════════
-- 4. Update profiles RLS
--    Keep existing self-access policies:
--      "Users can view own profile" (SELECT)
--      "Users can update own profile" (UPDATE)
--    Add admin/owner org-wide access
-- ═══════════════════════════════════════════

-- Admin + Owner can view all profiles in their org
CREATE POLICY "Admins can view org profiles"
  ON public.profiles FOR SELECT
  USING (
    organization_id = public.get_user_org_id()
    AND public.get_user_role() IN ('owner', 'admin')
  );

-- Owner can update any profile in org (role changes)
CREATE POLICY "Owner can update org profiles"
  ON public.profiles FOR UPDATE
  USING (
    organization_id = public.get_user_org_id()
    AND public.get_user_role() = 'owner'
  )
  WITH CHECK (
    organization_id = public.get_user_org_id()
    AND public.get_user_role() = 'owner'
  );
