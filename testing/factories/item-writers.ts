import { AccessRole } from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { serveLocal } from "@titan/server";
import { type CatalogContent, CatalogResultSchema, type CatalogUpdate } from "@titan/types";
import { writerBrowser } from "./browser-process.ts";
import { FixtureDatabase } from "./catalog.ts";
import { privateContents } from "./item-privacy.ts";
import { api, mcpClient, serverFixture } from "./server.ts";

export const writableContents = privateContents;
export const writerCases = writableContents.flatMap((content) =>
  ["api", "mcp", "sdk"].map((mode) => ({ content, kind: content.kind, mode })),
);

async function writerFixture(content: CatalogContent) {
  const fixture = await serverFixture();
  const peer = { workspaceId: fixture.identity.workspaceId, identityId: crypto.randomUUID() };
  await fixture.database.unsafe(FixtureDatabase.membership, [
    peer.workspaceId,
    peer.identityId,
    AccessRole.editor,
  ]);
  const server = serveLocal(fixture.catalog, peer, fixture.telemetry);
  const mcp = await mcpClient(server.url);
  const sdk = new TitanClient({ origin: server.url.origin });
  const close = async () => {
    await mcp.close();
    await server.stop(true);
    await fixture.server.stop(true);
    await fixture.telemetry.shutdown();
    await fixture.database.close();
  };
  try {
    const ownContent =
      content.kind === "knowledge" ? { ...content, ownerId: fixture.identity.identityId } : content;
    const created = await fixture.catalog.create(fixture.identity, {
      requestKey: "create",
      content: ownContent,
    });
    const shared = await fixture.catalog.update(fixture.identity, {
      id: created.id,
      expectedRevision: created.revision,
      requestKey: "share",
      content: {
        ...created.content,
        access: { projectId: null, readers: [], writers: [peer.identityId] },
      },
    });
    return { ...fixture, peer, server, mcp, sdk, created, shared, close };
  } catch (error) {
    await close();
    throw error;
  }
}

export async function withWriter<T>(
  content: CatalogContent,
  work: (fixture: Awaited<ReturnType<typeof writerFixture>>) => Promise<T>,
): Promise<T> {
  const fixture = await writerFixture(content);
  try {
    return await work(fixture);
  } finally {
    await fixture.close();
  }
}

async function updateWith(
  fixture: Awaited<ReturnType<typeof writerFixture>>,
  mode: string,
  request: CatalogUpdate,
) {
  if (mode === "sdk") return (await fixture.sdk.call("catalog.update", request)).result;
  if (mode === "mcp") {
    const response = await fixture.mcp.callTool({ name: "catalog_update", arguments: request });
    if (response.isError) throw new Error("Writer MCP request failed.");
    return CatalogResultSchema.parse(response.structuredContent).result;
  }
  const response = await api(fixture.server.url, "catalog.update", request);
  if (response.status !== 200) throw new Error("Writer API request failed.");
  return CatalogResultSchema.parse(await response.json()).result;
}

export async function itemWriterJourney(content: CatalogContent, mode: string) {
  return withWriter(content, async (fixture) => {
    const old = await api(fixture.server.url, "catalog.get", {
      id: fixture.shared.id,
      revision: 1,
    });
    const visible = await fixture.sdk.call("catalog.get", { id: fixture.shared.id });
    const request = {
      id: fixture.shared.id,
      expectedRevision: fixture.shared.revision,
      requestKey: "writer-edit",
      content: { ...fixture.shared.content, title: "Changed by a permitted writer" },
    };
    const edited = await updateWith(fixture, mode, request);
    const replay = await updateWith(fixture, mode, request);
    const ownerRead = await fixture.catalog.get(fixture.identity, { id: edited.id });
    const revoked = await fixture.catalog.update(fixture.identity, {
      id: edited.id,
      expectedRevision: edited.revision,
      requestKey: "revoke-writer",
      content: { ...edited.content, access: { projectId: null, readers: [], writers: [] } },
    });
    const deniedReplay = await api(fixture.server.url, "catalog.update", request);
    const deniedRead = await api(fixture.server.url, "catalog.get", {
      id: edited.id,
      revision: edited.revision,
    });
    const hiddenEvents = (await fixture.catalog.events(fixture.peer, {})).events;
    await fixture.catalog.update(fixture.identity, {
      id: edited.id,
      expectedRevision: revoked.revision,
      requestKey: "retain-reader",
      content: {
        ...revoked.content,
        access: { projectId: null, readers: [fixture.peer.identityId], writers: [] },
      },
    });
    const readerRead = await api(fixture.server.url, "catalog.get", {
      id: edited.id,
      revision: edited.revision,
    });
    const readerReplay = await api(fixture.server.url, "catalog.update", request);
    return {
      old: old.status,
      visible: visible.result.id === fixture.shared.id,
      revision: edited.revision,
      author: edited.authorId === fixture.peer.identityId,
      ownerRead: ownerRead.id === edited.id,
      replay: JSON.stringify(replay) === JSON.stringify(edited),
      retainedKnowledgeOwner:
        edited.content.kind !== "knowledge" ||
        edited.content.ownerId === fixture.identity.identityId,
      deniedReplay: deniedReplay.status,
      deniedRead: deniedRead.status,
      hiddenEvents,
      readerRead: readerRead.status,
      readerReplay: readerReplay.status,
    };
  });
}

export async function refusedWriterEdit(mode: string) {
  const content = writableContents.find((entry) => entry.kind === "knowledge");
  if (!content) throw new Error("Missing knowledge fixture.");
  return withWriter(content, async (fixture) => {
    if (mode === "reader-role")
      await fixture.database.unsafe(FixtureDatabase.permissions, [
        fixture.peer.workspaceId,
        fixture.peer.identityId,
        true,
        AccessRole.reader,
      ]);
    const edited = { ...fixture.shared.content };
    if (mode === "sharing")
      edited.access = {
        ...fixture.shared.content.access,
        projectId: null,
        readers: [crypto.randomUUID()],
      };
    if (mode === "project")
      edited.access = {
        ...fixture.shared.content.access,
        projectId: crypto.randomUUID(),
        readers: [],
      };
    if (mode === "knowledge-owner" && edited.kind === "knowledge")
      edited.ownerId = fixture.peer.identityId;
    const response = await api(fixture.server.url, "catalog.update", {
      id: fixture.shared.id,
      expectedRevision: fixture.shared.revision,
      requestKey: mode,
      content: edited,
    });
    const record = await fixture.catalog.get(fixture.identity, { id: fixture.shared.id });
    return { status: response.status, unchanged: record.revision === fixture.shared.revision };
  });
}

export async function writerDashboardJourney(mode: string) {
  const content = writableContents[0];
  if (!content) throw new Error("Missing skill fixture.");
  return withWriter(content, async (fixture) => {
    const result = await writerBrowser(fixture.server.url, fixture.shared.id, mode);
    const record = await fixture.catalog.get(fixture.identity, { id: fixture.shared.id });
    return { ...result, revision: record.revision, title: record.content.title };
  });
}

export async function writerArchiveJourney(content: CatalogContent, mode: string) {
  return withWriter(content, async (fixture) => {
    const request = {
      id: fixture.shared.id,
      expectedRevision: fixture.shared.revision,
      requestKey: "archive-as-writer",
    };
    const archived = await fixture.sdk.call("catalog.delete", request);
    const replay =
      mode === "mcp"
        ? CatalogResultSchema.parse(
            (await fixture.mcp.callTool({ name: "catalog_delete", arguments: request }))
              .structuredContent,
          )
        : mode === "api"
          ? CatalogResultSchema.parse(
              await (await api(fixture.server.url, "catalog.delete", request)).json(),
            )
          : await fixture.sdk.call("catalog.delete", request);
    const owner = await fixture.catalog.get(fixture.identity, {
      id: archived.result.id,
      revision: archived.result.revision,
    });
    await fixture.database.unsafe(FixtureDatabase.permissions, [
      fixture.peer.workspaceId,
      fixture.peer.identityId,
      true,
      AccessRole.reader,
    ]);
    const denied = await api(fixture.server.url, "catalog.delete", request);
    return {
      state: archived.result.state,
      replay: JSON.stringify(replay) === JSON.stringify(archived),
      owner: owner.digest === archived.result.digest,
      denied: denied.status,
      listed: (await fixture.catalog.list(fixture.identity, {})).length,
    };
  });
}
