import { createHash } from "node:crypto";
import {
  type CatalogContent,
  type CatalogRecord,
  CatalogRecordSchema,
  type Database,
  type Identity,
  RunRecordSchema,
} from "@titan/types";

export async function saveHistoricalItem(
  database: Database,
  identity: Identity,
  content: CatalogContent,
) {
  const record = CatalogRecordSchema.parse({
    id: crypto.randomUUID(),
    workspaceId: identity.workspaceId,
    revision: 1,
    authorId: identity.identityId,
    state: "draft",
    content,
    digest: createHash("sha256").update(JSON.stringify(content)).digest("hex"),
  });
  await database.unsafe(
    "INSERT INTO titan_catalog(workspace_id,id,kind,revision) VALUES ($1,$2,$3,1)",
    [record.workspaceId, record.id, content.kind],
  );
  await database.unsafe(
    "INSERT INTO titan_catalog_revision(workspace_id,entry_id,revision,author_id,digest,content) VALUES ($1,$2,1,$3,$4,$5::jsonb)",
    [record.workspaceId, record.id, record.authorId, record.digest, record.content],
  );
  return record;
}

export async function saveHistoricalRun(
  database: Database,
  identity: Identity,
  item: CatalogRecord,
  projectId: string | null,
) {
  const workflow = await saveHistoricalItem(database, identity, {
    kind: "workflow",
    title: "Saved work before project selection",
    access: { projectId, readers: [] },
    steps: [
      { key: "check", skill: { id: item.id, revision: item.revision }, persona: null, after: [] },
    ],
  });
  const run = RunRecordSchema.parse({
    id: crypto.randomUUID(),
    workspaceId: identity.workspaceId,
    ownerId: identity.identityId,
    revision: 1,
    workflow,
    inputs: [item],
    participants: [],
    brief: "Keep the saved work.",
    state: "queued",
    history: [
      {
        revision: 1,
        actorId: identity.identityId,
        action: "runs.start",
        step: null,
        time: Date.now(),
        output: null,
        sessionId: null,
        attempt: 0,
      },
    ],
    steps: [
      {
        key: "check",
        after: [],
        skill: item,
        persona: null,
        state: "queued",
        attempts: 0,
        actorId: null,
        sessionId: null,
        harness: null,
        token: null,
        expiresAt: null,
        output: null,
      },
    ],
  });
  await database.unsafe(
    "INSERT INTO titan_run(workspace_id,id,owner_id,revision,record) VALUES ($1,$2,$3,1,$4::jsonb)",
    [identity.workspaceId, run.id, identity.identityId, run],
  );
  return run;
}
