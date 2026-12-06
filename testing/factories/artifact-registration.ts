import { mkdir, mkdtemp, rename, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Catalog } from "@titan/catalog";
import { checkArtifactRootRegistration } from "@titan/storage";
import { mapCapped, readFileBytes } from "@titan/streams";
import { SQL } from "bun";
import { FixtureDatabase, newOwner } from "./catalog.ts";
import { newPerson, withPeople } from "./people.ts";
import { projectChange, projectRequest } from "./projects.ts";

export async function artifactRegistrationJourney(scope: string, reopen: boolean) {
  const root = await mkdtemp(join(tmpdir(), "titan-root-registration-"));
  try {
    return await withPeople(async (catalog, owner, database) => {
      const project =
        scope === "project" ? await catalog.projects.create(owner, projectRequest()) : null;
      if (project)
        await catalog.projectContexts.select(owner, {
          requestKey: "select",
          expectedRevision: 0,
          projectId: project.id,
        });
      const request = {
        requestKey: "register",
        scope,
        ownerId: owner.identityId,
        projectId: project?.id ?? null,
        location: root,
      };
      const first = await catalog.artifacts.registerRoot(
        owner,
        request,
        checkArtifactRootRegistration,
      );
      await writeFile(join(root, "file"), Buffer.from("retained"));
      const current = reopen ? new Catalog(database) : catalog;
      await current.initialize();
      const replay = await current.artifacts.registerRoot(
        owner,
        request,
        checkArtifactRootRegistration,
      );
      const roots = await current.artifacts.roots(owner, {});
      return {
        same: JSON.stringify(first) === JSON.stringify(replay),
        roots: roots.length,
        active: first.active,
        scope: first.scope,
        privateLocation: JSON.stringify(first).includes(root),
        retained: (await readFileBytes(join(root, "file"), 32)).toString(),
      };
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export async function artifactRegistrationBoundary(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-root-boundary-"));
  const first = join(root, "first");
  const second = join(root, mode === "prefix" ? "first-extra" : "second");
  await mkdir(join(first, "child"), { recursive: true });
  await mkdir(second);
  try {
    return await withPeople(async (catalog, owner, database) => {
      const request = {
        requestKey: "first",
        scope: "user",
        ownerId: owner.identityId,
        projectId: null,
        location: first,
      };
      await catalog.artifacts.registerRoot(owner, request, checkArtifactRootRegistration);
      await alterRegisteredRoot(mode, first, second);
      if (mode === "replay-identity")
        await database.unsafe(
          "UPDATE titan_artifact_root SET device=CASE WHEN device='0' THEN '1' ELSE '0' END WHERE workspace_id=$1",
          [owner.workspaceId],
        );
      const location = registrationPath(mode, root, first, second);
      const next = {
        ...request,
        requestKey: ["replay-changed", "replay-identity"].includes(mode) ? "first" : "next",
        location,
      };
      const failure = await catalog.artifacts
        .registerRoot(owner, next, checkArtifactRootRegistration)
        .then(
          () => null,
          (error: unknown) => error,
        );
      return { failure, count: (await catalog.artifacts.roots(owner, {})).length };
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

function registrationPath(mode: string, root: string, first: string, second: string) {
  if (["same", "replay-changed", "replay-identity"].includes(mode)) return first;
  if (mode === "nested") return join(first, "child");
  if (mode === "parent") return root;
  return second;
}

async function alterRegisteredRoot(mode: string, first: string, second: string) {
  if (["changed", "replay-changed"].includes(mode)) {
    await rename(first, `${first}-original`);
    await mkdir(first);
  }
  if (mode === "missing") await rm(first, { recursive: true });
  if (mode === "linked") {
    await rm(second, { recursive: true });
    await symlink(first, second);
  }
}

export async function artifactRegistrationAuthority(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-root-authority-"));
  try {
    return await withPeople(async (catalog, owner, database) => {
      const role = ["editor", "reader"].includes(mode) ? mode : "owner";
      const person = await catalog.people.update(owner, newPerson(role));
      const peer = { workspaceId: owner.workspaceId, identityId: person.identityId };
      const project = mode.includes("project")
        ? await catalog.projects.create(owner, projectRequest())
        : null;
      if (project && mode === "reader-project")
        await catalog.projects.update(owner, {
          ...projectChange(project),
          members: [...project.members, { identityId: peer.identityId, role: "reader" }],
        });
      if (project && mode === "archived-project")
        await catalog.projects.update(owner, { ...projectChange(project), active: false });
      if (mode === "revoked")
        await database.unsafe(FixtureDatabase.revoke, [owner.workspaceId, peer.identityId]);
      const actor = ["foreign-owner", "archived-project"].includes(mode) ? owner : peer;
      const request = {
        requestKey: "register",
        scope: project ? "project" : "user",
        ownerId: mode === "foreign-owner" ? crypto.randomUUID() : owner.identityId,
        projectId: project?.id ?? null,
        location: root,
      };
      return await catalog.artifacts
        .registerRoot(actor, request, checkArtifactRootRegistration)
        .then(
          () => null,
          (error: unknown) => error,
        );
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export async function artifactRegistrationReplay(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-root-replay-"));
  const second = join(root, "second");
  await mkdir(second);
  try {
    return await withPeople(async (catalog, owner, database) => {
      const request = {
        requestKey: "repeat",
        scope: "user",
        ownerId: owner.identityId,
        projectId: null,
        location: second,
      };
      const first = await catalog.artifacts.registerRoot(
        owner,
        request,
        checkArtifactRootRegistration,
      );
      if (mode === "revoked")
        await database.unsafe(FixtureDatabase.revoke, [owner.workspaceId, owner.identityId]);
      const alternate =
        mode === "changed-key" ? await catalog.people.update(owner, newPerson("editor")) : null;
      const next = alternate ? { ...request, ownerId: alternate.identityId } : request;
      const error = await catalog.artifacts
        .registerRoot(owner, next, checkArtifactRootRegistration)
        .then(
          () => null,
          (failure: unknown) => failure,
        );
      return { error, original: first.active };
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export async function concurrentArtifactRoots(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-root-race-"));
  const first = join(root, "first");
  const second =
    mode === "same"
      ? first
      : mode === "nested"
        ? join(first, "child")
        : join(root, mode === "prefix" ? "first-extra" : "second");
  await mkdir(first);
  if (second !== first) await mkdir(second);
  try {
    return await withPeople(async (catalog, owner, _database, schema) => {
      const peer = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
      try {
        await peer.unsafe(`SET search_path TO "${schema}"`);
        const other = new Catalog(peer);
        const requests = [first, second].map((location, index) => ({
          requestKey: `root-${index}`,
          scope: "user",
          ownerId: owner.identityId,
          projectId: null,
          location,
        }));
        const results = await mapCapped(requests, 2, (request, index) =>
          (index === 0 ? catalog : other).artifacts
            .registerRoot(owner, request, checkArtifactRootRegistration)
            .then(
              () => true,
              () => false,
            ),
        );
        return {
          accepted: results.filter(Boolean).length,
          count: (await catalog.artifacts.roots(owner, {})).length,
        };
      } finally {
        await peer.close();
      }
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export async function artifactRootLockHeld(scope: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-root-lock-"));
  const peer = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  try {
    return await withPeople(async (catalog, owner, database) => {
      const project =
        scope === "project" ? await catalog.projects.create(owner, projectRequest()) : null;
      const backend = await database.unsafe("SELECT pg_backend_pid() AS pid");
      let held = false;
      await catalog.artifacts.registerRoot(
        owner,
        {
          requestKey: "lock-probe",
          scope,
          ownerId: owner.identityId,
          projectId: project?.id ?? null,
          location: root,
        },
        async (candidate, existing) => {
          const rows = await peer.unsafe(
            `WITH guard AS (SELECT hashtextextended('titan-artifact-roots-v2',0) AS key)
             SELECT EXISTS (
               SELECT 1 FROM pg_locks, guard WHERE pid=$1 AND granted
                 AND locktype='advisory' AND mode='ExclusiveLock' AND objsubid=1
                 AND classid::bigint=((guard.key >> 32) & 4294967295)
                 AND objid::bigint=(guard.key & 4294967295)
             ) AS held`,
            [backend[0]?.pid],
          );
          held = rows[0]?.held === true;
          return checkArtifactRootRegistration(candidate, existing);
        },
      );
      return held;
    });
  } finally {
    await peer.close();
    await rm(root, { recursive: true, force: true });
  }
}

export async function artifactRootCapacity(count: number) {
  return withPeople(async (catalog, owner, database) => {
    await database.unsafe(
      `INSERT INTO titan_artifact_root(workspace_id,id,scope,scope_id,owner_id,project_id,location,device,inode)
      SELECT $1,gen_random_uuid(),'user',$2,$2,NULL,'/controlled/'||g::text,'0',g::text FROM generate_series(1,$3::integer) g`,
      [owner.workspaceId, owner.identityId, count],
    );
    let checked = 0;
    const result = await catalog.artifacts
      .registerRoot(
        owner,
        {
          requestKey: "capacity",
          scope: "user",
          ownerId: owner.identityId,
          projectId: null,
          location: "/controlled/candidate",
        },
        async () => {
          checked++;
          return { device: "777", inode: "777" };
        },
      )
      .then(
        () => null,
        (error: unknown) => error,
      );
    return { result, checked };
  });
}

export async function artifactForeignRoots(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-root-workspaces-"));
  const first = join(root, "first");
  const second =
    mode === "same"
      ? first
      : mode === "nested"
        ? join(first, "child")
        : join(root, mode === "prefix" ? "first-extra" : "second");
  await mkdir(first);
  if (second !== first) await mkdir(second);
  try {
    return await withPeople(async (catalog, owner) => {
      await catalog.artifacts.registerRoot(
        owner,
        {
          requestKey: "first",
          scope: "user",
          ownerId: owner.identityId,
          projectId: null,
          location: first,
        },
        checkArtifactRootRegistration,
      );
      const foreign = newOwner();
      await catalog.initializeOwner(foreign, "Other workspace");
      const error = await catalog.artifacts
        .registerRoot(
          foreign,
          {
            requestKey: "second",
            scope: "user",
            ownerId: foreign.identityId,
            projectId: null,
            location: second,
          },
          checkArtifactRootRegistration,
        )
        .then(
          () => null,
          (failure: unknown) => failure,
        );
      return { error, visible: (await catalog.artifacts.roots(foreign, {})).length };
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
