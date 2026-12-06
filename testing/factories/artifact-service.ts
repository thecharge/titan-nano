import { mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ArtifactOperations, ErrorCode } from "@titan/constants";
import { TitanClientError } from "@titan/sdk";
import { mapCapped } from "@titan/streams";
import {
  ArtifactListResultSchema,
  ArtifactResultSchema,
  ArtifactRevisionResultSchema,
  ArtifactRootResultSchema,
  ArtifactRootsResultSchema,
} from "@titan/types";
import { seedArtifactIndex } from "./artifact-index.ts";
import { operationClient } from "./operation-client.ts";
import { newPerson } from "./people.ts";
import { withPeopleServer } from "./people-server.ts";
import { projectChange, projectRequest } from "./projects.ts";

export async function artifactRootService(transport: string, scope: string) {
  const directory = await mkdtemp(join(tmpdir(), "titan-service-root-"));
  try {
    return await withPeopleServer(async (catalog, owner, base) => {
      const contextId = crypto.randomUUID();
      const project =
        scope === "project" ? await catalog.projects.create(owner, projectRequest()) : null;
      await catalog.projectContexts.select(
        { ...owner, contextId },
        { requestKey: "scope", expectedRevision: 0, projectId: project?.id ?? null },
      );
      const request = {
        requestKey: "checked-root",
        scope,
        ownerId: owner.identityId,
        projectId: project?.id ?? null,
        location: directory,
      };
      const first = ArtifactRootResultSchema.parse(
        await operationClient(base, transport, contextId, ArtifactOperations.registerRoot, request),
      ).result;
      const replay = ArtifactRootResultSchema.parse(
        await operationClient(base, transport, contextId, ArtifactOperations.registerRoot, request),
      ).result;
      const read = ArtifactRootResultSchema.parse(
        await operationClient(base, transport, contextId, ArtifactOperations.root, {
          id: first.id,
        }),
      ).result;
      const listed = ArtifactRootsResultSchema.parse(
        await operationClient(base, transport, contextId, ArtifactOperations.roots, {}),
      ).result;
      return {
        same: first.id === replay.id && first.id === read.id,
        roots: listed.map((root) => root.id),
        id: first.id,
        scope: first.scope,
        active: first.active,
        privateLocation: JSON.stringify({ first, replay, read, listed }).includes(directory),
      };
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export async function artifactMetadataService(transport: string, scope: string) {
  return withPeopleServer(async (catalog, owner, base, _asMember, database) => {
    const contextId = crypto.randomUUID();
    const project =
      scope === "project" ? await catalog.projects.create(owner, projectRequest()) : null;
    await catalog.projectContexts.select(
      { ...owner, contextId },
      { requestKey: "scope", expectedRevision: 0, projectId: project?.id ?? null },
    );
    const seeded = await seedArtifactIndex(database, owner, project?.id ?? null);
    const read = ArtifactResultSchema.parse(
      await operationClient(base, transport, contextId, ArtifactOperations.read, { id: seeded.id }),
    ).result;
    const listed = ArtifactListResultSchema.parse(
      await operationClient(base, transport, contextId, ArtifactOperations.list, {
        search: "Review",
        mediaType: "text/markdown",
      }),
    ).result;
    const revision = ArtifactRevisionResultSchema.parse(
      await operationClient(base, transport, contextId, ArtifactOperations.revision, {
        id: seeded.id,
        revision: 1,
      }),
    ).result;
    return {
      read: read.id === seeded.id,
      listed: listed.map((entry) => entry.id),
      id: seeded.id,
      checksum: revision.checksum === seeded.checksum,
      bytes: revision.bytes,
      privateLocation: JSON.stringify({ read, listed, revision }).includes(seeded.location),
      privateObject: JSON.stringify({ read, listed, revision }).includes(seeded.objectKey),
    };
  });
}

export async function refusedRootService(transport: string, mode: string) {
  const directory = await mkdtemp(join(tmpdir(), "titan-service-denied-"));
  try {
    return await withPeopleServer(async (catalog, owner, base, asMember) => {
      const contextId = crypto.randomUUID();
      const person = await catalog.people.update(
        owner,
        newPerson(["reader", "editor"].includes(mode) ? mode : "owner"),
      );
      const actor = ["reader", "editor"].includes(mode)
        ? { ...owner, identityId: person.identityId }
        : owner;
      const target = actor === owner ? base : asMember(actor).url;
      const location = join(directory, mode === "missing" ? "missing" : "folder");
      await mkdir(join(directory, "folder"));
      if (mode === "linked") await symlink(join(directory, "folder"), join(directory, "alias"));
      const request = {
        requestKey: "denied-root",
        scope: "user",
        ownerId: actor.identityId,
        projectId: null,
        location: mode === "linked" ? join(directory, "alias") : location,
      };
      if (mode === "changed-key") {
        await operationClient(base, transport, contextId, ArtifactOperations.registerRoot, request);
        request.ownerId = person.identityId;
      }
      return operationClient(
        target,
        transport,
        contextId,
        ArtifactOperations.registerRoot,
        request,
      ).then(
        () => ({ refused: false, code: null, privateLocation: false }),
        (error: unknown) => artifactServiceFailure(error, directory),
      );
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

function artifactServiceFailure(error: unknown, directory: string) {
  const text = error instanceof TitanClientError ? error.code : String(error);
  return {
    refused: true,
    code: Object.values(ErrorCode).find((code) => text.includes(code)) ?? null,
    privateLocation: text.includes(directory),
  };
}

export async function refusedArtifactService(transport: string, scope: string, mode: string) {
  return withPeopleServer(async (catalog, owner, _base, asMember, database) => {
    const person = await catalog.people.update(owner, newPerson("reader"));
    const peer = { ...owner, identityId: person.identityId };
    const actor = ["peer", "removed"].includes(mode) ? peer : owner;
    const contextId = crypto.randomUUID();
    const project = await catalog.projects.create(owner, projectRequest());
    const shared = await catalog.projects.update(owner, {
      ...projectChange(project),
      members: [...project.members, { identityId: peer.identityId, role: "reader" }],
    });
    const seeded = await seedArtifactIndex(
      database,
      owner,
      scope === "project" ? project.id : null,
    );
    await catalog.projectContexts.select(
      { ...actor, contextId },
      {
        requestKey: "scope",
        expectedRevision: 0,
        projectId:
          (scope === "project" && mode !== "unselected") || mode === "project-context"
            ? project.id
            : null,
      },
    );
    if (mode === "removed")
      await catalog.projects.update(owner, { ...projectChange(shared), members: project.members });
    const base = asMember(actor).url;
    const denied = await mapCapped(
      [
        { operation: ArtifactOperations.root, input: { id: seeded.rootId } },
        { operation: ArtifactOperations.read, input: { id: seeded.id } },
        { operation: ArtifactOperations.revision, input: { id: seeded.id, revision: 1 } },
      ],
      2,
      ({ operation, input }) =>
        operationClient(base, transport, contextId, operation, input).then(
          () => null,
          (error: unknown) => artifactServiceFailure(error, seeded.location),
        ),
    );
    const roots = ArtifactRootsResultSchema.parse(
      await operationClient(base, transport, contextId, ArtifactOperations.roots, {}),
    ).result;
    const files = ArtifactListResultSchema.parse(
      await operationClient(base, transport, contextId, ArtifactOperations.list, {}),
    ).result;
    return {
      codes: denied.map((entry) => entry?.code ?? null),
      roots: roots.length,
      files: files.length,
      privateLocation: JSON.stringify({ denied, roots, files }).includes(seeded.location),
    };
  });
}
