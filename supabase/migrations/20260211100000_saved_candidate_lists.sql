-- Saved candidate filter lists
-- Recruiters can save named filter combinations for quick access

CREATE TABLE public.saved_candidate_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT get_user_org_id()
    REFERENCES organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL DEFAULT auth.uid()
    REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  filters JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_saved_candidate_lists_org
  ON public.saved_candidate_lists(organization_id);

CREATE TRIGGER handle_updated_at
  BEFORE UPDATE ON public.saved_candidate_lists
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

ALTER TABLE public.saved_candidate_lists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "saved_candidate_lists_select"
  ON public.saved_candidate_lists FOR SELECT
  USING (organization_id = get_user_org_id());

CREATE POLICY "saved_candidate_lists_insert"
  ON public.saved_candidate_lists FOR INSERT
  WITH CHECK (organization_id = get_user_org_id());

CREATE POLICY "saved_candidate_lists_update"
  ON public.saved_candidate_lists FOR UPDATE
  USING (organization_id = get_user_org_id());

CREATE POLICY "saved_candidate_lists_delete"
  ON public.saved_candidate_lists FOR DELETE
  USING (organization_id = get_user_org_id());
