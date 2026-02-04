-- Fix profiles RLS: allow all org members to view org profiles
-- Previously only admins/owners could view other profiles, causing NULL names
-- in activity logs, communications, and match results for regular recruiters.

-- Drop the admin-only SELECT policy (too restrictive)
DROP POLICY IF EXISTS "Admins can view org profiles" ON public.profiles;

-- Add org-wide SELECT: any org member can see all profiles in their org
CREATE POLICY "Org members can view org profiles"
  ON public.profiles FOR SELECT
  USING (organization_id = public.get_user_org_id());
