-- ============================================================================
-- BuildBench — Phase A Transactional Command Boundary (Incremental Step 1)
-- Migration: 0003_phase_a_commands.sql
--
-- Scope (Step 1):
--   - bb_init_project: initializes engineering_projects, owner membership,
--     project_documents, empty layout_2d/layout_3d, and initial mutation_event.
--   - bb_mutate_project: atomic, idempotent, CAS-protected command processor
--     supporting:
--       * component.add
--       * component.remove (rejects wired instance unless cascade_wires = true)
--       * wire.create
--       * wire.remove
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Project Initialization RPC
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.bb_init_project(
  p_title text,
  p_description text DEFAULT '',
  p_visibility text DEFAULT 'private',
  p_canonical_id text DEFAULT NULL,
  p_legacy_source text DEFAULT NULL,
  p_legacy_id text DEFAULT NULL,
  p_mutation_id uuid DEFAULT gen_random_uuid()
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_project_id uuid;
  v_document_id uuid;
  v_event_id uuid;
  v_payload jsonb;
  v_payload_hash text;
  v_existing public.mutation_events%ROWTYPE;
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_title IS NULL OR char_length(trim(p_title)) = 0 THEN
    RAISE EXCEPTION 'Project title is required' USING ERRCODE = 'check_violation';
  END IF;

  IF p_visibility NOT IN ('private', 'public') THEN
    RAISE EXCEPTION 'Invalid visibility: %', p_visibility USING ERRCODE = 'check_violation';
  END IF;

  IF p_mutation_id IS NULL THEN
    RAISE EXCEPTION 'mutation_id is required' USING ERRCODE = 'check_violation';
  END IF;

  v_payload := jsonb_build_object(
    'title', p_title,
    'description', COALESCE(p_description, ''),
    'visibility', p_visibility,
    'canonical_id', p_canonical_id,
    'legacy_source', p_legacy_source,
    'legacy_id', p_legacy_id
  );
  v_payload_hash := encode(digest(jsonb_build_object('command', 'project.init', 'payload', v_payload)::text, 'sha256'), 'hex');

  -- Serialize concurrent inits for the same (actor, mutation_id) so that two
  -- racing requests cannot both pass the lookup below and create duplicate
  -- projects. Transaction-scoped; released at commit/rollback. Hash collisions
  -- only add harmless extra serialization.
  PERFORM pg_advisory_xact_lock(
    hashtextextended('bb_init_project:' || v_actor_id::text || ':' || p_mutation_id::text, 0)
  );

  -- Idempotency: the init mutation_id is unique per actor across ALL projects,
  -- because the mutation_events UNIQUE constraint is scoped per project_id.
  SELECT * INTO v_existing
  FROM public.mutation_events
  WHERE actor_id = v_actor_id
    AND mutation_id = p_mutation_id;

  IF FOUND THEN
    IF v_existing.payload_hash = v_payload_hash THEN
      RETURN v_existing.result || jsonb_build_object('idempotent_replay', true, 'event_id', v_existing.id);
    ELSE
      RAISE EXCEPTION 'Idempotency conflict: mutation_id % reused with different payload', p_mutation_id
        USING ERRCODE = 'unique_violation';
    END IF;
  END IF;

  -- Ensure profile exists for actor
  INSERT INTO public.profiles (id)
  VALUES (v_actor_id)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.engineering_projects (
    owner_id, title, description, visibility, canonical_id, legacy_source, legacy_id
  ) VALUES (
    v_actor_id, trim(p_title), COALESCE(p_description, ''), p_visibility, p_canonical_id, p_legacy_source, p_legacy_id
  )
  RETURNING id INTO v_project_id;

  INSERT INTO public.project_members (project_id, user_id, role, created_by)
  VALUES (v_project_id, v_actor_id, 'owner', v_actor_id);

  INSERT INTO public.project_documents (project_id, schema_version, head_seq)
  VALUES (v_project_id, 1, 0)
  RETURNING id INTO v_document_id;

  INSERT INTO public.layout_2d (document_id, project_id, schema_version, updated_by)
  VALUES (v_document_id, v_project_id, 1, v_actor_id);

  INSERT INTO public.layout_3d (document_id, project_id, schema_version, updated_by)
  VALUES (v_document_id, v_project_id, 1, v_actor_id);

  INSERT INTO public.mutation_events (
    project_id, document_id, actor_id, mutation_id,
    expected_seq, result_seq, command, payload_hash, payload, result, status
  ) VALUES (
    v_project_id, v_document_id, v_actor_id, p_mutation_id,
    0, 0, 'project.init', v_payload_hash, v_payload,
    jsonb_build_object('ok', true, 'project_id', v_project_id, 'document_id', v_document_id, 'head_seq', 0),
    'committed'
  )
  RETURNING id INTO v_event_id;

  RETURN jsonb_build_object(
    'ok', true,
    'project_id', v_project_id,
    'document_id', v_document_id,
    'head_seq', 0,
    'event_id', v_event_id
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Transactional Graph Mutation RPC (Step 1: component.add/remove, wire.create/remove)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.bb_mutate_project(
  p_project_id uuid,
  p_document_id uuid,
  p_expected_seq bigint,
  p_mutation_id uuid,
  p_command text,
  p_payload jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_doc public.project_documents%ROWTYPE;
  v_existing public.mutation_events%ROWTYPE;
  v_payload_hash text;
  v_new_seq bigint;
  v_event_id uuid;
  v_result jsonb;
  v_comp_id text;
  v_wire_id text;
  v_cascade boolean;
  v_deleted_wires text[];
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Command payload must be a JSON object' USING ERRCODE = 'check_violation';
  END IF;

  IF p_project_id IS NULL OR p_document_id IS NULL OR p_mutation_id IS NULL OR p_command IS NULL THEN
    RAISE EXCEPTION 'project_id, document_id, mutation_id and command are required' USING ERRCODE = 'check_violation';
  END IF;

  IF p_expected_seq IS NULL OR p_expected_seq < 0 THEN
    RAISE EXCEPTION 'expected_seq must be a non-negative integer' USING ERRCODE = 'check_violation';
  END IF;

  -- Authorize editor or owner
  IF NOT public.bb_has_project_role(p_project_id, ARRAY['owner', 'editor']) THEN
    RAISE EXCEPTION 'Forbidden: editor or owner role required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- Mirror RLS read semantics: archived projects are not mutable
  IF EXISTS (SELECT 1 FROM public.engineering_projects WHERE id = p_project_id AND archived_at IS NOT NULL) THEN
    RAISE EXCEPTION 'Project % is archived', p_project_id USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- Lock document row for serialized CAS & idempotency
  SELECT * INTO v_doc
  FROM public.project_documents
  WHERE id = p_document_id AND project_id = p_project_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Document % not found in project %', p_document_id, p_project_id
      USING ERRCODE = 'no_data_found';
  END IF;

  v_payload_hash := encode(digest(jsonb_build_object('command', p_command, 'payload', p_payload)::text, 'sha256'), 'hex');

  -- Idempotency check
  SELECT * INTO v_existing
  FROM public.mutation_events
  WHERE project_id = p_project_id
    AND actor_id = v_actor_id
    AND mutation_id = p_mutation_id;

  IF FOUND THEN
    IF v_existing.payload_hash = v_payload_hash THEN
      RETURN v_existing.result || jsonb_build_object('idempotent_replay', true, 'event_id', v_existing.id);
    ELSE
      RAISE EXCEPTION 'Idempotency conflict: mutation_id % reused with different payload', p_mutation_id
        USING ERRCODE = 'unique_violation';
    END IF;
  END IF;

  -- Compare-and-swap sequence check
  IF v_doc.head_seq <> p_expected_seq THEN
    RETURN jsonb_build_object(
      'ok', false,
      'conflict', true,
      'expected_seq', p_expected_seq,
      'current_seq', v_doc.head_seq,
      'head_revision_id', v_doc.head_revision_id
    );
  END IF;

  v_new_seq := v_doc.head_seq + 1;

  -- Command dispatch
  IF p_command = 'component.add' THEN
    v_comp_id := p_payload ->> 'id';
    INSERT INTO public.component_instances (
      document_id, id, project_id, catalogue_id, designator, name, category,
      hardware_model, pins, properties, origin, extras
    ) VALUES (
      p_document_id,
      v_comp_id,
      p_project_id,
      p_payload ->> 'catalogue_id',
      COALESCE(p_payload ->> 'designator', ''),
      COALESCE(p_payload ->> 'name', ''),
      COALESCE(p_payload ->> 'category', 'General'),
      COALESCE(p_payload ->> 'hardware_model', ''),
      COALESCE(p_payload -> 'pins', '[]'::jsonb),
      COALESCE(p_payload -> 'properties', '{}'::jsonb),
      COALESCE(p_payload ->> 'origin', 'user'),
      p_payload -> 'extras'
    );
    v_result := jsonb_build_object('ok', true, 'head_seq', v_new_seq, 'component_id', v_comp_id);

  ELSIF p_command = 'component.remove' THEN
    v_comp_id := p_payload ->> 'id';
    v_cascade := COALESCE((p_payload ->> 'cascade_wires')::boolean, false);

    IF NOT EXISTS (
      SELECT 1 FROM public.component_instances WHERE document_id = p_document_id AND id = v_comp_id
    ) THEN
      RAISE EXCEPTION 'Component % not found in document %', v_comp_id, p_document_id
        USING ERRCODE = 'no_data_found';
    END IF;

    SELECT COALESCE(array_agg(id), ARRAY[]::text[]) INTO v_deleted_wires
    FROM public.project_wires
    WHERE document_id = p_document_id
      AND (from_instance_id = v_comp_id OR to_instance_id = v_comp_id);

    IF array_length(v_deleted_wires, 1) > 0 AND NOT v_cascade THEN
      RAISE EXCEPTION 'Component % has % attached wire(s); pass cascade_wires=true to remove',
        v_comp_id, array_length(v_deleted_wires, 1)
        USING ERRCODE = 'foreign_key_violation';
    END IF;

    IF v_cascade AND array_length(v_deleted_wires, 1) > 0 THEN
      DELETE FROM public.project_wires
      WHERE document_id = p_document_id AND id = ANY(v_deleted_wires);
    END IF;

    DELETE FROM public.component_instances
    WHERE document_id = p_document_id AND id = v_comp_id;

    v_result := jsonb_build_object(
      'ok', true,
      'head_seq', v_new_seq,
      'removed_component_id', v_comp_id,
      'removed_wire_ids', to_jsonb(v_deleted_wires)
    );

  ELSIF p_command = 'wire.create' THEN
    v_wire_id := p_payload ->> 'id';
    INSERT INTO public.project_wires (
      document_id, id, project_id, from_instance_id, from_pin_id,
      to_instance_id, to_pin_id, net_id, attributes, origin
    ) VALUES (
      p_document_id,
      v_wire_id,
      p_project_id,
      p_payload ->> 'from_instance_id',
      p_payload ->> 'from_pin_id',
      p_payload ->> 'to_instance_id',
      p_payload ->> 'to_pin_id',
      p_payload ->> 'net_id',
      COALESCE(p_payload -> 'attributes', '{}'::jsonb),
      COALESCE(p_payload ->> 'origin', 'user')
    );
    v_result := jsonb_build_object('ok', true, 'head_seq', v_new_seq, 'wire_id', v_wire_id);

  ELSIF p_command = 'wire.remove' THEN
    v_wire_id := p_payload ->> 'id';
    DELETE FROM public.project_wires
    WHERE document_id = p_document_id AND id = v_wire_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Wire % not found in document %', v_wire_id, p_document_id
        USING ERRCODE = 'no_data_found';
    END IF;

    v_result := jsonb_build_object('ok', true, 'head_seq', v_new_seq, 'removed_wire_id', v_wire_id);

  ELSE
    RAISE EXCEPTION 'Unsupported Phase A Step 1 command: %', p_command
      USING ERRCODE = 'invalid_parameter_value';
  END IF;

  UPDATE public.project_documents
  SET head_seq = v_new_seq, updated_at = timezone('utc', now())
  WHERE id = p_document_id;

  INSERT INTO public.mutation_events (
    project_id, document_id, actor_id, mutation_id,
    expected_seq, result_seq, command, payload_hash, payload, result, status
  ) VALUES (
    p_project_id, p_document_id, v_actor_id, p_mutation_id,
    p_expected_seq, v_new_seq, p_command, v_payload_hash, p_payload, v_result, 'committed'
  )
  RETURNING id INTO v_event_id;

  RETURN v_result || jsonb_build_object('event_id', v_event_id);
END;
$$;

REVOKE ALL ON FUNCTION public.bb_init_project(text, text, text, text, text, text, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.bb_mutate_project(uuid, uuid, bigint, uuid, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bb_init_project(text, text, text, text, text, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bb_mutate_project(uuid, uuid, bigint, uuid, text, jsonb) TO authenticated;
