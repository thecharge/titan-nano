export const ItemAccessSql = {
  schema: `CREATE OR REPLACE FUNCTION titan_can_read(space uuid,item uuid,version integer,actor uuid)
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM titan_catalog_revision first_version
    JOIN titan_catalog_revision selected ON selected.workspace_id=first_version.workspace_id
      AND selected.entry_id=first_version.entry_id AND selected.revision=version
    JOIN titan_catalog c ON c.workspace_id=first_version.workspace_id AND c.id=first_version.entry_id
    JOIN titan_catalog_revision current_version ON current_version.workspace_id=c.workspace_id
      AND current_version.entry_id=c.id AND current_version.revision=c.revision
    WHERE first_version.workspace_id=space AND first_version.entry_id=item AND first_version.revision=1
      AND (first_version.author_id=actor OR (
        (COALESCE(selected.content#>'{access,readers}','[]'::jsonb) ? actor::text
          OR COALESCE(selected.content#>'{access,writers}','[]'::jsonb) ? actor::text)
        AND (COALESCE(current_version.content#>'{access,readers}','[]'::jsonb) ? actor::text
          OR COALESCE(current_version.content#>'{access,writers}','[]'::jsonb) ? actor::text)
      ))
  )
$$;`,
  write: `SELECT first_version.author_id AS "ownerId",current_version.content
    FROM titan_catalog c
    JOIN titan_catalog_revision first_version ON first_version.workspace_id=c.workspace_id
      AND first_version.entry_id=c.id AND first_version.revision=1
    JOIN titan_catalog_revision current_version ON current_version.workspace_id=c.workspace_id
      AND current_version.entry_id=c.id AND current_version.revision=c.revision
    WHERE c.workspace_id=$1 AND c.id=$2 AND (first_version.author_id=$3::uuid
      OR COALESCE(current_version.content#>'{access,writers}','[]'::jsonb) ? $3::text
      OR COALESCE(current_version.content#>'{access,writerProjects}','[]'::jsonb)
        ? titan_selected_project(c.workspace_id,$3::uuid,$4::uuid)::text)
    AND titan_can_read_context(c.workspace_id,c.id,c.revision,$3::uuid,$4::uuid)`,
} as const;
