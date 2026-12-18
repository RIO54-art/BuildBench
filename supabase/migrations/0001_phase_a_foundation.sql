-- ============================================================================
-- BuildBench — Phase A Foundation Schema (Additive Only)
-- Migration: 0001_phase_a_foundation.sql
--
-- Design guarantees:
--   - Cloud engineering project IDs are UUID.
--   - Component, pin, net, and wire IDs preserve stable string IDs scoped to
--     (document_id, id), matching lib/projectDocument.ts STABLE_ID_PATTERN.
--   - Wires are the sole electrical connectivity authority.
--   - Phase A validates wire endpoints against instance-level pins JSONB;
--     normalized catalog pin FKs are deferred to Phase B.
--   - 2D and 3D layouts are independent tables with no connectivity authority.
--   - Storage buckets and asset_metadata are deferred per Phase A scope.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Stable ID Validation Helper
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.bb_is_stable_id(val text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT val IS NOT NULL
    AND char_length(val) BETWEEN 1 AND 128
    AND val ~ '^[A-Za-z0-9_][A-Za-z0-9_.:-]*$'
    AND val NOT IN ('__proto__', 'constructor', 'prototype');
$$;

-- ----------------------------------------------------------------------------
-- 2. Profiles (1:1 with auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- Minimal failure-safe auth.users -> profiles trigger
CREATE OR REPLACE FUNCTION public.bb_handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', split_part(COALESCE(NEW.email, ''), '@', 1), '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.bb_handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. Engineering Projects (UUID PK + preserved legacy/canonical identifiers)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.engineering_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id),
  title text NOT NULL CHECK (char_length(trim(title)) > 0),
  description text NOT NULL DEFAULT '',
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public')),
  canonical_id text NULL CHECK (canonical_id IS NULL OR public.bb_is_stable_id(canonical_id)),
  legacy_source text NULL CHECK (legacy_source IS NULL OR legacy_source IN ('canonical', '3d-project', '3d-default', '2d-project', '2d-default')),
  legacy_id text NULL CHECK (legacy_id IS NULL OR public.bb_is_stable_id(legacy_id)),
  archived_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_engineering_projects_owner ON public.engineering_projects(owner_id);
CREATE INDEX IF NOT EXISTS idx_engineering_projects_visibility ON public.engineering_projects(visibility) WHERE archived_at IS NULL;

-- ----------------------------------------------------------------------------
-- 4. Project Members (with final-owner protection)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_members (
  project_id uuid NOT NULL REFERENCES public.engineering_projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'editor', 'commenter', 'viewer')),
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (project_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_project_members_user_role ON public.project_members(user_id, project_id, role);

CREATE OR REPLACE FUNCTION public.bb_guard_last_owner()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  remaining_owners integer;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.role = 'owner' THEN
      -- Allow full project cascade delete
      IF NOT EXISTS (SELECT 1 FROM public.engineering_projects WHERE id = OLD.project_id) THEN
        RETURN OLD;
      END IF;
      SELECT count(*) INTO remaining_owners
      FROM public.project_members
      WHERE project_id = OLD.project_id AND role = 'owner' AND user_id <> OLD.user_id;
      IF remaining_owners = 0 THEN
        RAISE EXCEPTION 'Cannot remove the final owner of project %', OLD.project_id
          USING ERRCODE = 'check_violation';
      END IF;
    END IF;
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.role = 'owner' AND NEW.role <> 'owner' THEN
      SELECT count(*) INTO remaining_owners
      FROM public.project_members
      WHERE project_id = OLD.project_id AND role = 'owner' AND user_id <> OLD.user_id;
      IF remaining_owners = 0 THEN
        RAISE EXCEPTION 'Cannot downgrade the final owner of project %', OLD.project_id
          USING ERRCODE = 'check_violation';
      END IF;
    END IF;
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_project_members_last_owner ON public.project_members;
CREATE TRIGGER trg_project_members_last_owner
  BEFORE UPDATE OR DELETE ON public.project_members
  FOR EACH ROW EXECUTE FUNCTION public.bb_guard_last_owner();

-- ----------------------------------------------------------------------------
-- 5. Project Documents (Mutable Head State)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL UNIQUE REFERENCES public.engineering_projects(id) ON DELETE CASCADE,
  schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version >= 1),
  head_revision_id uuid NULL,
  head_seq bigint NOT NULL DEFAULT 0 CHECK (head_seq >= 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (id, project_id)
);

-- ----------------------------------------------------------------------------
-- 6. Component Instances (Preserved string IDs + Phase A instance-level pins)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.component_instances (
  document_id uuid NOT NULL,
  id text NOT NULL CHECK (public.bb_is_stable_id(id)),
  project_id uuid NOT NULL,
  component_revision_id uuid NULL, -- Deferred FK to Phase B catalog_revisions
  catalogue_id text NULL CHECK (catalogue_id IS NULL OR public.bb_is_stable_id(catalogue_id)),
  designator text NOT NULL CHECK (char_length(trim(designator)) > 0),
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  category text NOT NULL DEFAULT 'General',
  hardware_model text NOT NULL DEFAULT '',
  pins jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(pins) = 'array'),
  properties jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(properties) = 'object'),
  origin text NOT NULL DEFAULT 'user' CHECK (origin IN ('canonical', 'legacy', 'user')),
  extras jsonb NULL CHECK (extras IS NULL OR jsonb_typeof(extras) = 'object'),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (document_id, id),
  FOREIGN KEY (document_id, project_id) REFERENCES public.project_documents(id, project_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_component_instances_project ON public.component_instances(project_id, document_id);

-- Validate instance pins JSONB array structure and uniqueness
CREATE OR REPLACE FUNCTION public.bb_validate_instance_pins()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  pin_el jsonb;
  pin_id text;
  seen_ids text[] := ARRAY[]::text[];
BEGIN
  FOR pin_el IN SELECT jsonb_array_elements(NEW.pins)
  LOOP
    IF jsonb_typeof(pin_el) <> 'object' THEN
      RAISE EXCEPTION 'Each pin entry must be a JSON object' USING ERRCODE = 'check_violation';
    END IF;
    pin_id := pin_el ->> 'id';
    IF NOT public.bb_is_stable_id(pin_id) THEN
      RAISE EXCEPTION 'Invalid pin id: %', COALESCE(pin_id, '<null>') USING ERRCODE = 'check_violation';
    END IF;
    IF pin_id = ANY(seen_ids) THEN
      RAISE EXCEPTION 'Duplicate pin id % on component %', pin_id, NEW.id USING ERRCODE = 'unique_violation';
    END IF;
    seen_ids := array_append(seen_ids, pin_id);
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_component_instances_validate_pins ON public.component_instances;
CREATE TRIGGER trg_component_instances_validate_pins
  BEFORE INSERT OR UPDATE OF pins ON public.component_instances
  FOR EACH ROW EXECUTE FUNCTION public.bb_validate_instance_pins();

-- ----------------------------------------------------------------------------
-- 7. Project Nets (Non-authoritative annotations only)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_nets (
  document_id uuid NOT NULL,
  id text NOT NULL CHECK (public.bb_is_stable_id(id)),
  project_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata) = 'object' AND NOT (metadata ? 'pins') AND NOT (metadata ? 'connectedPins')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (document_id, id),
  FOREIGN KEY (document_id, project_id) REFERENCES public.project_documents(id, project_id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 8. Project Wires (Sole Electrical Connectivity Authority)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_wires (
  document_id uuid NOT NULL,
  id text NOT NULL CHECK (public.bb_is_stable_id(id)),
  project_id uuid NOT NULL,
  from_instance_id text NOT NULL,
  from_pin_id text NOT NULL CHECK (public.bb_is_stable_id(from_pin_id)),
  to_instance_id text NOT NULL,
  to_pin_id text NOT NULL CHECK (public.bb_is_stable_id(to_pin_id)),
  net_id text NULL,
  attributes jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(attributes) = 'object'),
  origin text NOT NULL DEFAULT 'user' CHECK (origin IN ('canonical', 'user', 'legacy')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (document_id, id),
  FOREIGN KEY (document_id, project_id) REFERENCES public.project_documents(id, project_id) ON DELETE CASCADE,
  FOREIGN KEY (document_id, from_instance_id) REFERENCES public.component_instances(document_id, id),
  FOREIGN KEY (document_id, to_instance_id) REFERENCES public.component_instances(document_id, id),
  FOREIGN KEY (document_id, net_id) REFERENCES public.project_nets(document_id, id),
  CONSTRAINT chk_wire_not_self_loop CHECK (NOT (from_instance_id = to_instance_id AND from_pin_id = to_pin_id))
);

-- Reject duplicate unordered endpoint pairs within the same document
CREATE UNIQUE INDEX IF NOT EXISTS idx_project_wires_unique_endpoints
  ON public.project_wires (
    document_id,
    (CASE WHEN (from_instance_id, from_pin_id) <= (to_instance_id, to_pin_id) THEN from_instance_id ELSE to_instance_id END),
    (CASE WHEN (from_instance_id, from_pin_id) <= (to_instance_id, to_pin_id) THEN from_pin_id ELSE to_pin_id END),
    (CASE WHEN (from_instance_id, from_pin_id) <= (to_instance_id, to_pin_id) THEN to_instance_id ELSE from_instance_id END),
    (CASE WHEN (from_instance_id, from_pin_id) <= (to_instance_id, to_pin_id) THEN to_pin_id ELSE from_pin_id END)
  );
CREATE INDEX IF NOT EXISTS idx_project_wires_project ON public.project_wires(project_id, document_id);

-- Phase A instance-level pin existence check for both wire endpoints
CREATE OR REPLACE FUNCTION public.bb_validate_wire_instance_pins()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  from_pins jsonb;
  to_pins jsonb;
BEGIN
  SELECT pins INTO from_pins
  FROM public.component_instances
  WHERE document_id = NEW.document_id AND id = NEW.from_instance_id;

  IF from_pins IS NULL OR NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(from_pins) p WHERE p ->> 'id' = NEW.from_pin_id
  ) THEN
    RAISE EXCEPTION 'Source pin %.% does not exist on instance in document %',
      NEW.from_instance_id, NEW.from_pin_id, NEW.document_id
      USING ERRCODE = 'foreign_key_violation';
  END IF;

  SELECT pins INTO to_pins
  FROM public.component_instances
  WHERE document_id = NEW.document_id AND id = NEW.to_instance_id;

  IF to_pins IS NULL OR NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(to_pins) p WHERE p ->> 'id' = NEW.to_pin_id
  ) THEN
    RAISE EXCEPTION 'Target pin %.% does not exist on instance in document %',
      NEW.to_instance_id, NEW.to_pin_id, NEW.document_id
      USING ERRCODE = 'foreign_key_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_project_wires_validate_pins ON public.project_wires;
CREATE TRIGGER trg_project_wires_validate_pins
  BEFORE INSERT OR UPDATE ON public.project_wires
  FOR EACH ROW EXECUTE FUNCTION public.bb_validate_wire_instance_pins();

-- ----------------------------------------------------------------------------
-- 9. Independent 2D and 3D Layouts (Presentation Only)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.bb_layout_has_no_connectivity(payload jsonb)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT jsonb_typeof(payload) = 'object'
    AND NOT (payload ? 'connectedPins')
    AND NOT (payload ? 'fromComponentId')
    AND NOT (payload ? 'toComponentId')
    AND NOT (payload ? 'fromPinId')
    AND NOT (payload ? 'toPinId');
$$;

CREATE TABLE IF NOT EXISTS public.layout_2d (
  document_id uuid PRIMARY KEY,
  project_id uuid NOT NULL,
  schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version >= 1),
  payload jsonb NOT NULL DEFAULT '{"components":{},"wires":{}}'::jsonb CHECK (public.bb_layout_has_no_connectivity(payload)),
  layout_seq bigint NOT NULL DEFAULT 0 CHECK (layout_seq >= 0),
  updated_by uuid NULL REFERENCES public.profiles(id),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  FOREIGN KEY (document_id, project_id) REFERENCES public.project_documents(id, project_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.layout_3d (
  document_id uuid PRIMARY KEY,
  project_id uuid NOT NULL,
  schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version >= 1),
  payload jsonb NOT NULL DEFAULT '{"components":{},"wires":{}}'::jsonb CHECK (public.bb_layout_has_no_connectivity(payload)),
  layout_seq bigint NOT NULL DEFAULT 0 CHECK (layout_seq >= 0),
  updated_by uuid NULL REFERENCES public.profiles(id),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  FOREIGN KEY (document_id, project_id) REFERENCES public.project_documents(id, project_id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 10. Project Revisions (Immutable Snapshots)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  document_id uuid NOT NULL,
  seq bigint NOT NULL CHECK (seq >= 0),
  parent_revision_id uuid NULL REFERENCES public.project_revisions(id),
  snapshot jsonb NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'),
  content_hash text NOT NULL CHECK (char_length(content_hash) >= 16),
  checkpoint_kind text NOT NULL DEFAULT 'manual' CHECK (checkpoint_kind IN ('bootstrap', 'manual', 'autosave', 'import', 'rollback')),
  schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version >= 1),
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  FOREIGN KEY (document_id, project_id) REFERENCES public.project_documents(id, project_id) ON DELETE CASCADE,
  UNIQUE (document_id, seq)
);

-- Resolve circular head_revision_id FK on project_documents
ALTER TABLE public.project_documents
  DROP CONSTRAINT IF EXISTS fk_project_documents_head_revision;
ALTER TABLE public.project_documents
  ADD CONSTRAINT fk_project_documents_head_revision
  FOREIGN KEY (head_revision_id) REFERENCES public.project_revisions(id);

-- ----------------------------------------------------------------------------
-- 11. Mutation Events (Append-Only Audit & Idempotency)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.mutation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  document_id uuid NOT NULL,
  actor_id uuid NOT NULL REFERENCES public.profiles(id),
  mutation_id uuid NOT NULL,
  expected_seq bigint NOT NULL CHECK (expected_seq >= 0),
  result_seq bigint NOT NULL CHECK (result_seq >= 0),
  command text NOT NULL CHECK (char_length(trim(command)) > 0),
  payload_hash text NOT NULL CHECK (char_length(payload_hash) >= 16),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  result jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'committed' CHECK (status IN ('committed', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  FOREIGN KEY (document_id, project_id) REFERENCES public.project_documents(id, project_id) ON DELETE CASCADE,
  UNIQUE (project_id, actor_id, mutation_id)
);

CREATE INDEX IF NOT EXISTS idx_mutation_events_doc_seq ON public.mutation_events(document_id, result_seq);

-- Enforce append-only immutability on project_revisions and mutation_events
CREATE OR REPLACE FUNCTION public.bb_deny_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Table % is append-only; % is prohibited', TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

DROP TRIGGER IF EXISTS trg_project_revisions_immutable ON public.project_revisions;
CREATE TRIGGER trg_project_revisions_immutable
  BEFORE UPDATE OR DELETE ON public.project_revisions
  FOR EACH ROW EXECUTE FUNCTION public.bb_deny_mutation();

DROP TRIGGER IF EXISTS trg_mutation_events_immutable ON public.mutation_events;
CREATE TRIGGER trg_mutation_events_immutable
  BEFORE UPDATE OR DELETE ON public.mutation_events
  FOR EACH ROW EXECUTE FUNCTION public.bb_deny_mutation();
