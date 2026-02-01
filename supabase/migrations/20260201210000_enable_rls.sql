-- Migration B: Enable RLS on all tables
-- Run AFTER seed-users.ts has populated profiles

-- ═══════════════════════════════════════════
-- PROFILES (own row access only)
-- ═══════════════════════════════════════════
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- ═══════════════════════════════════════════
-- ORGANIZATIONS (read own org)
-- ═══════════════════════════════════════════
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own organization"
  ON public.organizations FOR SELECT
  USING (id = public.get_user_org_id());

-- ═══════════════════════════════════════════
-- ORG-SCOPED TABLES (12 tables)
-- Full CRUD scoped to user's organization
-- ═══════════════════════════════════════════

-- agencies
ALTER TABLE public.agencies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can select agencies"
  ON public.agencies FOR SELECT USING (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can insert agencies"
  ON public.agencies FOR INSERT WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can update agencies"
  ON public.agencies FOR UPDATE USING (organization_id = public.get_user_org_id()) WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can delete agencies"
  ON public.agencies FOR DELETE USING (organization_id = public.get_user_org_id());

-- candidate_applications
ALTER TABLE public.candidate_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can select candidate_applications"
  ON public.candidate_applications FOR SELECT USING (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can insert candidate_applications"
  ON public.candidate_applications FOR INSERT WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can update candidate_applications"
  ON public.candidate_applications FOR UPDATE USING (organization_id = public.get_user_org_id()) WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can delete candidate_applications"
  ON public.candidate_applications FOR DELETE USING (organization_id = public.get_user_org_id());

-- candidate_sources
ALTER TABLE public.candidate_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can select candidate_sources"
  ON public.candidate_sources FOR SELECT USING (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can insert candidate_sources"
  ON public.candidate_sources FOR INSERT WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can update candidate_sources"
  ON public.candidate_sources FOR UPDATE USING (organization_id = public.get_user_org_id()) WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can delete candidate_sources"
  ON public.candidate_sources FOR DELETE USING (organization_id = public.get_user_org_id());

-- candidates
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can select candidates"
  ON public.candidates FOR SELECT USING (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can insert candidates"
  ON public.candidates FOR INSERT WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can update candidates"
  ON public.candidates FOR UPDATE USING (organization_id = public.get_user_org_id()) WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can delete candidates"
  ON public.candidates FOR DELETE USING (organization_id = public.get_user_org_id());

-- client_recruiters
ALTER TABLE public.client_recruiters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can select client_recruiters"
  ON public.client_recruiters FOR SELECT USING (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can insert client_recruiters"
  ON public.client_recruiters FOR INSERT WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can update client_recruiters"
  ON public.client_recruiters FOR UPDATE USING (organization_id = public.get_user_org_id()) WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can delete client_recruiters"
  ON public.client_recruiters FOR DELETE USING (organization_id = public.get_user_org_id());

-- clients
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can select clients"
  ON public.clients FOR SELECT USING (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can insert clients"
  ON public.clients FOR INSERT WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can update clients"
  ON public.clients FOR UPDATE USING (organization_id = public.get_user_org_id()) WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can delete clients"
  ON public.clients FOR DELETE USING (organization_id = public.get_user_org_id());

-- closures
ALTER TABLE public.closures ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can select closures"
  ON public.closures FOR SELECT USING (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can insert closures"
  ON public.closures FOR INSERT WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can update closures"
  ON public.closures FOR UPDATE USING (organization_id = public.get_user_org_id()) WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can delete closures"
  ON public.closures FOR DELETE USING (organization_id = public.get_user_org_id());

-- end_user_clients
ALTER TABLE public.end_user_clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can select end_user_clients"
  ON public.end_user_clients FOR SELECT USING (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can insert end_user_clients"
  ON public.end_user_clients FOR INSERT WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can update end_user_clients"
  ON public.end_user_clients FOR UPDATE USING (organization_id = public.get_user_org_id()) WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can delete end_user_clients"
  ON public.end_user_clients FOR DELETE USING (organization_id = public.get_user_org_id());

-- job_requisitions (special: public read for published JRs)
ALTER TABLE public.job_requisitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can select job_requisitions"
  ON public.job_requisitions FOR SELECT USING (organization_id = public.get_user_org_id());
CREATE POLICY "Published JRs are publicly readable"
  ON public.job_requisitions FOR SELECT USING (published_on_website = true);
CREATE POLICY "Org members can insert job_requisitions"
  ON public.job_requisitions FOR INSERT WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can update job_requisitions"
  ON public.job_requisitions FOR UPDATE USING (organization_id = public.get_user_org_id()) WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can delete job_requisitions"
  ON public.job_requisitions FOR DELETE USING (organization_id = public.get_user_org_id());

-- sourcing_channels
ALTER TABLE public.sourcing_channels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can select sourcing_channels"
  ON public.sourcing_channels FOR SELECT USING (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can insert sourcing_channels"
  ON public.sourcing_channels FOR INSERT WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can update sourcing_channels"
  ON public.sourcing_channels FOR UPDATE USING (organization_id = public.get_user_org_id()) WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can delete sourcing_channels"
  ON public.sourcing_channels FOR DELETE USING (organization_id = public.get_user_org_id());

-- sourcing_platforms
ALTER TABLE public.sourcing_platforms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can select sourcing_platforms"
  ON public.sourcing_platforms FOR SELECT USING (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can insert sourcing_platforms"
  ON public.sourcing_platforms FOR INSERT WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can update sourcing_platforms"
  ON public.sourcing_platforms FOR UPDATE USING (organization_id = public.get_user_org_id()) WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can delete sourcing_platforms"
  ON public.sourcing_platforms FOR DELETE USING (organization_id = public.get_user_org_id());

-- team_members
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can select team_members"
  ON public.team_members FOR SELECT USING (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can insert team_members"
  ON public.team_members FOR INSERT WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can update team_members"
  ON public.team_members FOR UPDATE USING (organization_id = public.get_user_org_id()) WITH CHECK (organization_id = public.get_user_org_id());
CREATE POLICY "Org members can delete team_members"
  ON public.team_members FOR DELETE USING (organization_id = public.get_user_org_id());

-- ═══════════════════════════════════════════
-- JUNCTION TABLES (5 tables)
-- Authenticated users get full CRUD
-- ═══════════════════════════════════════════

ALTER TABLE public.agency_technologies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage agency_technologies"
  ON public.agency_technologies FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

ALTER TABLE public.candidate_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage candidate_skills"
  ON public.candidate_skills FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

ALTER TABLE public.candidate_technologies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage candidate_technologies"
  ON public.candidate_technologies FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

ALTER TABLE public.jr_required_technologies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage jr_required_technologies"
  ON public.jr_required_technologies FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

ALTER TABLE public.jr_sourcers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage jr_sourcers"
  ON public.jr_sourcers FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- ═══════════════════════════════════════════
-- REFERENCE/LOOKUP TABLES (12 tables)
-- Anyone can SELECT, authenticated can INSERT
-- ═══════════════════════════════════════════

ALTER TABLE public.candidate_status_definitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read candidate_status_definitions"
  ON public.candidate_status_definitions FOR SELECT USING (true);
CREATE POLICY "Authenticated can insert candidate_status_definitions"
  ON public.candidate_status_definitions FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

ALTER TABLE public.candidate_status_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read candidate_status_history"
  ON public.candidate_status_history FOR SELECT USING (true);
CREATE POLICY "Authenticated can insert candidate_status_history"
  ON public.candidate_status_history FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read cities"
  ON public.cities FOR SELECT USING (true);

ALTER TABLE public.compensation_modalities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read compensation_modalities"
  ON public.compensation_modalities FOR SELECT USING (true);

ALTER TABLE public.countries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read countries"
  ON public.countries FOR SELECT USING (true);

ALTER TABLE public.demand_status_definitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read demand_status_definitions"
  ON public.demand_status_definitions FOR SELECT USING (true);

ALTER TABLE public.designations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read designations"
  ON public.designations FOR SELECT USING (true);

ALTER TABLE public.employment_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read employment_types"
  ON public.employment_types FOR SELECT USING (true);

ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read job_applications"
  ON public.job_applications FOR SELECT USING (true);
CREATE POLICY "Anyone can insert job_applications"
  ON public.job_applications FOR INSERT WITH CHECK (true);

ALTER TABLE public.position_names ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read position_names"
  ON public.position_names FOR SELECT USING (true);

ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read skills"
  ON public.skills FOR SELECT USING (true);

ALTER TABLE public.technologies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read technologies"
  ON public.technologies FOR SELECT USING (true);
CREATE POLICY "Authenticated can insert technologies"
  ON public.technologies FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
