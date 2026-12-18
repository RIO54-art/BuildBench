-- ============================================================================
-- BuildBench — Phase A Security & Row-Level Security (RLS)
-- Migration: 0002_phase_a_rls.sql
--
-- Security model:
--   - Default deny on every exposed table.
--   - Direct client writes to graph/document/revision/event tables are denied;
--     mutations execute strictly through validated RPCs.
--   - Non-recursive SECURITY DEFINER helper predicates with pinned search_path.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Enable RLS on all Phase A tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.engineering_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.component_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_nets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_wires ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.layout_2d ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.layout_3d ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mutation_events ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 2. Revoke direct write privileges from anon / authenticated
-- ----------------------------------------------------------------------------
REVOKE ALL ON public.profiles FROM anon, authenticated;
REVOKE ALL ON public.engineering_projects FROM anon, authenticated;
REVOKE ALL ON public.project_members FROM anon, authenticated;
REVOKE ALL ON public.project_documents FROM anon, authenticated;
REVOKE ALL ON public.component_instances FROM anon, authenticated;
REVOKE ALL ON public.project_nets FROM anon, authenticated;
REVOKE ALL ON public.project_wires FROM anon, authenticated;
REVOKE ALL ON public.layout_2d FROM anon, authenticated;
REVOKE ALL ON public.layout_3d FROM anon, authenticated;
REVOKE ALL ON public.project_revisions FROM anon, authenticated;
REVOKE ALL ON public.mutation_events FROM anon, authenticated;

-- Authenticated users can SELECT (filtered by RLS) and update only own profile display_name
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (display_name, updated_at) ON public.profiles TO authenticated;

GRANT SELECT ON public.engineering_projects TO anon, authenticated;
GRANT SELECT ON public.project_members TO authenticated;
GRANT SELECT ON public.project_documents TO anon, authenticated;
GRANT SELECT ON public.component_instances TO anon, authenticated;
GRANT SELECT ON public.project_nets TO anon, authenticated;
GRANT SELECT ON public.project_wires TO anon, authenticated;
GRANT SELECT ON public.layout_2d TO anon, authenticated;
GRANT SELECT ON public.layout_3d TO anon, authenticated;
GRANT SELECT ON public.project_revisions TO authenticated;
GRANT SELECT ON public.mutation_events TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. Membership & Visibility Helper Predicates (Non-Recursive)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.bb_has_project_role(p_project_id uuid, p_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.project_members pm
    WHERE pm.project_id = p_project_id
      AND pm.user_id = auth.uid()
      AND pm.role = ANY(p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.bb_can_read_project(p_project_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.engineering_projects ep
    WHERE ep.id = p_project_id
      AND ep.archived_at IS NULL
      AND (
        ep.visibility = 'public'
        OR public.bb_has_project_role(p_project_id, ARRAY['owner', 'editor', 'commenter', 'viewer'])
      )
  );
$$;

REVOKE ALL ON FUNCTION public.bb_has_project_role(uuid, text[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.bb_can_read_project(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bb_has_project_role(uuid, text[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bb_can_read_project(uuid) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. RLS Policies
-- ----------------------------------------------------------------------------

-- profiles: own profile only
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- engineering_projects: members or public non-archived
DROP POLICY IF EXISTS projects_select_visible ON public.engineering_projects;
CREATE POLICY projects_select_visible ON public.engineering_projects
  FOR SELECT TO anon, authenticated
  USING (
    archived_at IS NULL
    AND (
      visibility = 'public'
      OR public.bb_has_project_role(id, ARRAY['owner', 'editor', 'commenter', 'viewer'])
    )
  );

-- project_members: members of the project only (never public/anon)
DROP POLICY IF EXISTS project_members_select_member ON public.project_members;
CREATE POLICY project_members_select_member ON public.project_members
  FOR SELECT TO authenticated
  USING (public.bb_has_project_role(project_id, ARRAY['owner', 'editor', 'commenter', 'viewer']));

-- project_documents, instances, nets, wires, layouts: readable when project is readable
DROP POLICY IF EXISTS documents_select_visible ON public.project_documents;
CREATE POLICY documents_select_visible ON public.project_documents
  FOR SELECT TO anon, authenticated
  USING (public.bb_can_read_project(project_id));

DROP POLICY IF EXISTS instances_select_visible ON public.component_instances;
CREATE POLICY instances_select_visible ON public.component_instances
  FOR SELECT TO anon, authenticated
  USING (public.bb_can_read_project(project_id));

DROP POLICY IF EXISTS nets_select_visible ON public.project_nets;
CREATE POLICY nets_select_visible ON public.project_nets
  FOR SELECT TO anon, authenticated
  USING (public.bb_can_read_project(project_id));

DROP POLICY IF EXISTS wires_select_visible ON public.project_wires;
CREATE POLICY wires_select_visible ON public.project_wires
  FOR SELECT TO anon, authenticated
  USING (public.bb_can_read_project(project_id));

DROP POLICY IF EXISTS layout_2d_select_visible ON public.layout_2d;
CREATE POLICY layout_2d_select_visible ON public.layout_2d
  FOR SELECT TO anon, authenticated
  USING (public.bb_can_read_project(project_id));

DROP POLICY IF EXISTS layout_3d_select_visible ON public.layout_3d;
CREATE POLICY layout_3d_select_visible ON public.layout_3d
  FOR SELECT TO anon, authenticated
  USING (public.bb_can_read_project(project_id));

-- project_revisions & mutation_events: owner and editor only (never public/viewer/commenter)
DROP POLICY IF EXISTS revisions_select_editor ON public.project_revisions;
CREATE POLICY revisions_select_editor ON public.project_revisions
  FOR SELECT TO authenticated
  USING (public.bb_has_project_role(project_id, ARRAY['owner', 'editor']));

DROP POLICY IF EXISTS events_select_editor ON public.mutation_events;
CREATE POLICY events_select_editor ON public.mutation_events
  FOR SELECT TO authenticated
  USING (public.bb_has_project_role(project_id, ARRAY['owner', 'editor']));
