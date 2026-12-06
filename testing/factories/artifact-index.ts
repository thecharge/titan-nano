import { createHash } from "node:crypto";
import { Catalog, CatalogError } from "@titan/catalog";
import { ArtifactState, ErrorCode, KnowledgeScope } from "@titan/constants";
import type { Database, Identity } from "@titan/types";
import { newOwner } from "./catalog.ts";
import { newPerson, withPeople } from "./people.ts";
import { projectChange, projectRequest } from "./projects.ts";

async function selectArtifactProject(
  catalog: Catalog,
  identity: Identity,
  projectId: string | null,
) {
  const selected = await catalog.projectContexts.selection(identity);
  return catalog.projectContexts.select(identity, {
    requestKey: crypto.randomUUID(),
    expectedRevision: selected.revision,
    projectId,
  });
}

export async function seedArtifactIndex(
  database: Database,
  identity: Identity,
  projectId: string | null = null,
  state: ArtifactState = ArtifactState.Ready,
) {
  const rootId = crypto.randomUUID();
  const id = crypto.randomUUID();
  const objectKey = crypto.randomUUID();
  const location = `/private/artifact-fixture/${rootId}`;
  const inode = BigInt(`0x${rootId.replaceAll("-", "").slice(0, 16)}`).toString();
  const scope = projectId ? KnowledgeScope.project : KnowledgeScope.user;
  const scopeId = projectId ?? identity.identityId;
  const checksum = createHash("sha256").update(Buffer.from("file")).digest("hex");
  await database.begin(async (transaction) => {
    await transaction.unsafe(
      `INSERT INTO titan_artifact_root(workspace_id,id,scope,scope_id,owner_id,project_id,location,device,inode,active)
      VALUES ($1,$2,$3,$4,$5,$6,$7,'1',$8,true)`,
      [
        identity.workspaceId,
        rootId,
        scope,
        scopeId,
        identity.identityId,
        projectId,
        location,
        inode,
      ],
    );
    await transaction.unsafe(
      `INSERT INTO titan_artifact(workspace_id,id,scope,scope_id,owner_id,project_id,name,media_type,tags,metadata,state,current_revision)
      VALUES ($1,$2,$3,$4,$5,$6,'Review notes','text/markdown','["notes"]','{"topic":"review"}',$7,$8)`,
      [
        identity.workspaceId,
        id,
        scope,
        scopeId,
        identity.identityId,
        projectId,
        state,
        state === ArtifactState.Ready ? 1 : null,
      ],
    );
    await transaction.unsafe(
      `INSERT INTO titan_artifact_revision(workspace_id,artifact_id,revision,root_id,scope,scope_id,object_key,bytes,checksum,media_type,state)
      VALUES ($1,$2,1,$3,$4,$5,$6,4,$7,'text/markdown',$8)`,
      [identity.workspaceId, id, rootId, scope, scopeId, objectKey, checksum, state],
    );
  });
  return { rootId, id, objectKey, location, checksum };
}

export async function artifactIndexJourney(scope: string, reopen: boolean) {
  return withPeople(async (catalog, owner, database) => {
    const project =
      scope === "project" ? await catalog.projects.create(owner, projectRequest()) : null;
    await selectArtifactProject(catalog, owner, project?.id ?? null);
    const seeded = await seedArtifactIndex(database, owner, project?.id ?? null);
    const index = reopen ? new Catalog(database) : catalog;
    await index.initialize();
    const result = {
      root: await index.artifacts.root(owner, { id: seeded.rootId }),
      roots: await index.artifacts.roots(owner, {}),
      record: await index.artifacts.read(owner, { id: seeded.id }),
      records: await index.artifacts.list(owner, {}),
      revision: await index.artifacts.revision(owner, { id: seeded.id, revision: 1 }),
    };
    const text = JSON.stringify(result);
    return {
      root: result.root.id === seeded.rootId,
      roots: result.roots.map((root) => root.id),
      record: result.record.id === seeded.id,
      records: result.records.map((record) => record.id),
      revision:
        result.revision.checksum === seeded.checksum && result.revision.rootId === seeded.rootId,
      privateLocation: text.includes(seeded.location),
      privateObject: text.includes(seeded.objectKey),
      expectedRoot: seeded.rootId,
      expectedRecord: seeded.id,
    };
  });
}

const refusedArtifactContexts = [
  { scope: "user", mode: "peer" },
  { scope: "user", mode: "project-context" },
  { scope: "user", mode: "foreign" },
  { scope: "user", mode: "revoked" },
  { scope: "project", mode: "peer" },
  { scope: "project", mode: "foreign" },
  { scope: "project", mode: "revoked" },
  { scope: "project", mode: "removed" },
  { scope: "project", mode: "archived" },
  { scope: "project", mode: "personal-context" },
];
export const artifactRefusalCases = refusedArtifactContexts.flatMap((context) =>
  ["root", "roots", "read", "list", "revision"].map((operation) => ({
    ...context,
    operation,
    expectedError:
      context.mode === "revoked"
        ? ErrorCode.denied
        : ["roots", "list"].includes(operation)
          ? null
          : ErrorCode.missing,
  })),
);

export async function refusedArtifactIndex(scope: string, mode: string, operation: string) {
  return withPeople(async (catalog, owner, database) => {
    const person = await catalog.people.update(owner, newPerson("editor"));
    const peer = { workspaceId: owner.workspaceId, identityId: person.identityId };
    const project =
      scope === "project" ? await catalog.projects.create(owner, projectRequest()) : null;
    const changed = project
      ? await catalog.projects.update(owner, {
          ...projectChange(project),
          members: [...project.members, { identityId: peer.identityId, role: "reader" }],
        })
      : null;
    const seeded = await seedArtifactIndex(
      database,
      mode === "revoked" && !project ? peer : owner,
      project?.id ?? null,
    );
    let actor: Identity = ["peer", "foreign", "revoked", "removed"].includes(mode) ? peer : owner;
    await selectArtifactProject(
      catalog,
      actor,
      mode === "peer" || mode === "personal-context" ? null : (project?.id ?? null),
    );
    if (mode === "project-context") {
      const other = await catalog.projects.create(owner, projectRequest());
      await selectArtifactProject(catalog, owner, other.id);
    }
    if (mode === "foreign") {
      actor = newOwner();
      await catalog.initializeOwner(actor, "Foreign artifact workspace");
    }
    if (mode === "revoked")
      await catalog.people.update(owner, {
        ...newPerson("editor", person.identityId),
        expectedRevision: person.revision,
        active: false,
      });
    if (mode === "removed" && changed)
      await catalog.projects.update(owner, {
        ...projectChange(changed),
        members: changed.members.filter((member) => member.identityId !== peer.identityId),
      });
    if (mode === "archived" && changed)
      await catalog.projects.update(owner, { ...projectChange(changed), active: false });
    const value = await inspectArtifactOperation(catalog, actor, operation, seeded).catch(
      (error: unknown) => error,
    );
    return {
      invisible: Array.isArray(value) ? value.length === 0 : value instanceof CatalogError,
      error: value instanceof CatalogError ? value.code : null,
    };
  });
}

async function inspectArtifactOperation(
  catalog: Catalog,
  identity: Identity,
  operation: string,
  seeded: Awaited<ReturnType<typeof seedArtifactIndex>>,
) {
  if (operation === "root") return catalog.artifacts.root(identity, { id: seeded.rootId });
  if (operation === "roots") return catalog.artifacts.roots(identity, {});
  if (operation === "read") return catalog.artifacts.read(identity, { id: seeded.id });
  if (operation === "list") return catalog.artifacts.list(identity, {});
  return catalog.artifacts.revision(identity, { id: seeded.id, revision: 1 });
}

export async function artifactIndexPaging(limit: number) {
  return withPeople(async (catalog, owner, database) => {
    const first = await seedArtifactIndex(database, owner);
    const second = await seedArtifactIndex(database, owner);
    const ids = [first.id, second.id].sort();
    const page = await catalog.artifacts.list(owner, {
      limit,
      search: "review",
      state: "ready",
      mediaType: "text/markdown",
    });
    const following = await catalog.artifacts.list(owner, { after: page.at(-1)?.id, limit });
    const roots = await catalog.artifacts.roots(owner, { limit, active: true });
    const remaining = await catalog.artifacts.roots(owner, { after: roots.at(-1)?.id, limit });
    return {
      ids: [...page, ...following].map((item) => item.id),
      expected: ids,
      rootCount: roots.length + remaining.length,
    };
  });
}

export async function unavailableArtifactRevision(state: string) {
  return withPeople(async (catalog, owner, database) => {
    const seeded = await seedArtifactIndex(
      database,
      owner,
      null,
      state === "pending" ? ArtifactState.Pending : ArtifactState.Deleted,
    );
    return catalog.artifacts.revision(owner, { id: seeded.id, revision: 1 });
  });
}

export async function artifactIndexConstraint(mode: string) {
  return withPeople(async (catalog, owner, database) => {
    const seeded = await seedArtifactIndex(database, owner);
    const peer = await catalog.people.update(owner, newPerson("editor"));
    const other = await seedArtifactIndex(database, {
      workspaceId: owner.workspaceId,
      identityId: peer.identityId,
    });
    const failure = await database
      .begin(async (transaction) => {
        const sql = constraintStatement(mode);
        await transaction.unsafe(sql, [owner.workspaceId, seeded.id, seeded.rootId, other.rootId]);
      })
      .then(
        () => null,
        (error: unknown) => error,
      );
    const retained = await catalog.artifacts.revision(owner, { id: seeded.id, revision: 1 });
    return {
      failure,
      record: await catalog.artifacts.read(owner, { id: seeded.id }),
      retained: retained.checksum === seeded.checksum && retained.rootId === seeded.rootId,
    };
  });
}

function constraintStatement(mode: string): string {
  if (mode === "rename")
    return "UPDATE titan_artifact SET name='Updated notes' WHERE workspace_id=$1 AND id=$2 AND $3::uuid IS NOT NULL AND $4::uuid IS NOT NULL";
  if (mode === "valid-tags")
    return `UPDATE titan_artifact SET tags='["reviewed"]' WHERE workspace_id=$1 AND id=$2 AND $3::uuid IS NOT NULL AND $4::uuid IS NOT NULL`;
  if (mode === "current")
    return "UPDATE titan_artifact SET current_revision=999 WHERE workspace_id=$1 AND id=$2 AND $3::uuid IS NOT NULL AND $4::uuid IS NOT NULL";
  if (mode === "publication")
    return "UPDATE titan_artifact_revision SET state='pending' WHERE workspace_id=$1 AND artifact_id=$2 AND root_id=$3 AND $4::uuid IS NOT NULL";
  if (mode === "scope")
    return "UPDATE titan_artifact_revision SET root_id=$4 WHERE workspace_id=$1 AND artifact_id=$2 AND root_id=$3";
  if (mode === "checksum")
    return "UPDATE titan_artifact_revision SET checksum='unchecked' WHERE workspace_id=$1 AND artifact_id=$2 AND root_id=$3 AND $4::uuid IS NOT NULL";
  if (mode === "bytes")
    return "UPDATE titan_artifact_revision SET bytes=8589934593 WHERE workspace_id=$1 AND artifact_id=$2 AND root_id=$3 AND $4::uuid IS NOT NULL";
  if (mode === "revision-delete")
    return "DELETE FROM titan_artifact_revision WHERE workspace_id=$1 AND artifact_id=$2 AND root_id=$3 AND $4::uuid IS NOT NULL";
  if (mode === "root-delete")
    return "DELETE FROM titan_artifact_root WHERE workspace_id=$1 AND id=$3 AND $2::uuid IS NOT NULL AND $4::uuid IS NOT NULL";
  if (mode === "metadata")
    return "UPDATE titan_artifact SET metadata='[]' WHERE workspace_id=$1 AND id=$2 AND $3::uuid IS NOT NULL AND $4::uuid IS NOT NULL";
  if (mode === "tags")
    return "UPDATE titan_artifact SET tags='{}' WHERE workspace_id=$1 AND id=$2 AND $3::uuid IS NOT NULL AND $4::uuid IS NOT NULL";
  return "UPDATE titan_artifact_root SET scope_id=$4 WHERE workspace_id=$1 AND id=$3 AND $2::uuid IS NOT NULL";
}
