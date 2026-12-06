import { AccessRole } from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { serveLocal } from "@titan/server";
import { type CatalogContent, CatalogResultSchema } from "@titan/types";
import { scriptContent, templateContent } from "./authoring.ts";
import { privacyBrowser } from "./browser-process.ts";
import { FixtureDatabase, skill, validContents } from "./catalog.ts";
import { componentContent } from "./components.ts";
import { projectRequest } from "./projects.ts";
import { api, mcpClient, serverFixture } from "./server.ts";

export const privateContents = [
  ...validContents.map((content) =>
    content.kind === "workflow" ? { ...content, steps: [] } : content,
  ),
  scriptContent(),
  templateContent(),
  componentContent(),
];

export async function itemPrivacy(content: CatalogContent) {
  const fixture = await serverFixture();
  const peer = { workspaceId: fixture.identity.workspaceId, identityId: crypto.randomUUID() };
  await fixture.database.unsafe(FixtureDatabase.membership, [
    peer.workspaceId,
    peer.identityId,
    AccessRole.editor,
  ]);
  const server = serveLocal(fixture.catalog, peer, fixture.telemetry);
  const client = await mcpClient(server.url);
  try {
    const ownContent =
      content.kind === "knowledge" ? { ...content, ownerId: fixture.identity.identityId } : content;
    const created = await fixture.catalog.create(fixture.identity, {
      requestKey: "create",
      content: ownContent,
    });
    const hidden = await api(server.url, "catalog.get", { id: created.id });
    const initialList = await fixture.catalog.list(peer, {});
    const initialEvents = await fixture.catalog.events(peer, {});
    const sdk = new TitanClient({ origin: fixture.server.url.origin });
    const shared = (
      await sdk.call("catalog.update", {
        id: created.id,
        expectedRevision: 1,
        requestKey: "share",
        content: { ...created.content, access: { projectId: null, readers: [peer.identityId] } },
      })
    ).result;
    const visible = CatalogResultSchema.parse(
      (await client.callTool({ name: "catalog_get", arguments: { id: shared.id } }))
        .structuredContent,
    ).result;
    const old = await api(server.url, "catalog.get", { id: shared.id, revision: 1 });
    const forbiddenWrite = await api(server.url, "catalog.update", {
      id: shared.id,
      expectedRevision: 2,
      requestKey: "steal",
      content: { ...shared.content, title: "Changed by a reader" },
    });
    await sdk.call("catalog.update", {
      id: shared.id,
      expectedRevision: 2,
      requestKey: "unshare",
      content: { ...shared.content, access: { projectId: null, readers: [] } },
    });
    const revoked = await api(server.url, "catalog.get", { id: shared.id, revision: 2 });
    const revokedMcp = await client.callTool({
      name: "catalog_get",
      arguments: { id: shared.id, revision: 2 },
    });
    return {
      hidden: hidden.status,
      initialList,
      initialEvents: initialEvents.events,
      visible: visible.id === shared.id,
      old: old.status,
      forbiddenWrite: forbiddenWrite.status,
      revoked: revoked.status,
      revokedMcp: revokedMcp.isError,
      events: (await fixture.catalog.events(peer, {})).events,
      list: await fixture.catalog.list(peer, {}),
    };
  } finally {
    await client.close();
    await server.stop(true);
    await fixture.close();
  }
}

export async function duplicateItems(mode: string) {
  const fixture = await serverFixture();
  try {
    const projectId = (await fixture.catalog.projects.create(fixture.identity, projectRequest()))
      .id;
    const firstIdentity = { ...fixture.identity, contextId: crypto.randomUUID() };
    await fixture.catalog.projectContexts.select(firstIdentity, {
      requestKey: crypto.randomUUID(),
      expectedRevision: 0,
      projectId,
    });
    const secondIdentity =
      mode === "other-project"
        ? { ...fixture.identity, contextId: crypto.randomUUID() }
        : firstIdentity;
    const secondProjectId =
      mode === "other-project"
        ? (await fixture.catalog.projects.create(fixture.identity, projectRequest())).id
        : projectId;
    if (mode === "other-project")
      await fixture.catalog.projectContexts.select(secondIdentity, {
        requestKey: crypto.randomUUID(),
        expectedRevision: 0,
        projectId: secondProjectId,
      });
    const content = { ...skill(), access: { projectId, readers: [] } };
    const first = await fixture.catalog.create(firstIdentity, {
      requestKey: "first",
      deduplicate: true,
      content,
    });
    const secondContent =
      mode === "other-project"
        ? { ...content, access: { projectId: secondProjectId, readers: [] } }
        : content;
    const second = await fixture.catalog.create(secondIdentity, {
      requestKey: "second",
      deduplicate: mode !== "disabled",
      content: secondContent,
    });
    const replay = await fixture.catalog.create(secondIdentity, {
      requestKey: "second",
      deduplicate: mode !== "disabled",
      content: secondContent,
    });
    return {
      equal: first.id === second.id,
      replay: replay.id === second.id,
      count: (await fixture.catalog.list(firstIdentity, { projectId })).length,
      events:
        (await fixture.catalog.events(firstIdentity, {})).events.length +
        (mode === "other-project"
          ? (await fixture.catalog.events(secondIdentity, {})).events.length
          : 0),
    };
  } finally {
    await fixture.close();
  }
}

export async function dependencyPrivacy(mode: string) {
  const fixture = await serverFixture();
  const peer = { workspaceId: fixture.identity.workspaceId, identityId: crypto.randomUUID() };
  try {
    await fixture.database.unsafe(FixtureDatabase.membership, [
      peer.workspaceId,
      peer.identityId,
      AccessRole.editor,
    ]);
    const record = await fixture.catalog.create(fixture.identity, {
      requestKey: "skill",
      content: {
        ...skill(),
        access: {
          projectId: null,
          readers: ["shared", "revoked"].includes(mode) ? [peer.identityId] : [],
        },
      },
    });
    if (mode === "revoked")
      await fixture.catalog.update(fixture.identity, {
        id: record.id,
        expectedRevision: 1,
        requestKey: "revoke",
        content: { ...record.content, access: { projectId: null, readers: [] } },
      });
    const author = mode === "owner" ? fixture.identity : peer;
    return await createPrivateDependency(fixture, author, record.id);
  } finally {
    await fixture.close();
  }
}

export async function foreignDeduplication() {
  const fixture = await serverFixture();
  const peer = { workspaceId: fixture.identity.workspaceId, identityId: crypto.randomUUID() };
  try {
    await fixture.database.unsafe(FixtureDatabase.membership, [
      peer.workspaceId,
      peer.identityId,
      AccessRole.editor,
    ]);
    const content = skill();
    const first = await fixture.catalog.create(fixture.identity, {
      requestKey: "first",
      deduplicate: true,
      content,
    });
    const second = await fixture.catalog.create(peer, {
      requestKey: "second",
      deduplicate: true,
      content,
    });
    const left = fixture.catalog.create(peer, {
      requestKey: "left",
      deduplicate: true,
      content: { ...content, title: "Concurrent import" },
    });
    const right = fixture.catalog.create(peer, {
      requestKey: "right",
      deduplicate: true,
      content: { ...content, title: "Concurrent import" },
    });
    const one = await left;
    const two = await right;
    return {
      private: first.id !== second.id,
      concurrent: one.id === two.id,
      own: (await fixture.catalog.list(peer, {})).length,
    };
  } finally {
    await fixture.close();
  }
}

export async function privacyAuthoring(mode: string) {
  const fixture = await serverFixture();
  try {
    const result = await privacyBrowser(fixture.server.url, mode);
    const saved =
      result.id === null
        ? null
        : await fixture.catalog.get(
            { ...fixture.identity, contextId: result.contextId },
            { id: result.id },
          );
    return {
      result,
      access: saved?.content.access,
      records: await fixture.catalog.list(fixture.identity, {}),
    };
  } finally {
    await fixture.close();
  }
}

async function createPrivateDependency(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  author: typeof fixture.identity,
  id: string,
) {
  try {
    await fixture.catalog.create(author, {
      requestKey: "persona",
      content: {
        kind: "persona",
        title: "Review",
        objective: "Check the result.",
        skills: [{ id, revision: 1 }],
      },
    });
    return { allowed: true, error: null };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { allowed: false, error: error.message };
  }
}
