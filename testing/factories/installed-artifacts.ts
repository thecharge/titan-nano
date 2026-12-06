import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { seedArtifactIndex } from "./artifact-index.ts";
import { execute, type sdkConsumerFixture } from "./installed-sdk.ts";
import { newPerson } from "./people.ts";
import { withPeopleServer } from "./people-server.ts";
import { projectRequest } from "./projects.ts";

export async function installedArtifactJourney(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
  scope: string,
  mode: string,
) {
  const directory = await mkdtemp(join(tmpdir(), "titan-installed-artifact-"));
  try {
    await mkdir(join(directory, "folder"));
    if (mode === "linked") await symlink(join(directory, "folder"), join(directory, "alias"));
    return await withPeopleServer(async (catalog, owner, base, asMember, database) => {
      const person = await catalog.people.update(owner, newPerson("reader"));
      const actor = mode === "reader" ? { ...owner, identityId: person.identityId } : owner;
      const contextId = crypto.randomUUID();
      const project =
        scope === "project" ? await catalog.projects.create(owner, projectRequest()) : null;
      await catalog.projectContexts.select(
        { ...actor, contextId },
        {
          requestKey: "installed-scope",
          expectedRevision: 0,
          projectId: project?.id ?? null,
        },
      );
      const input = {
        contextId,
        mode,
        root: {
          requestKey: "installed-root",
          scope,
          ownerId: owner.identityId,
          projectId: project?.id ?? null,
          location: join(directory, mode === "linked" ? "alias" : "folder"),
        },
      };
      await writeFile(join(fixture.root, "artifact-input.json"), JSON.stringify(input));
      await writeFile(join(fixture.root, "artifact-consumer.mjs"), artifactConsumer);
      const command = [
        runtime === "bun" ? process.execPath : "node",
        "artifact-consumer.mjs",
        (mode === "reader" ? asMember(actor).url : base).origin,
      ];
      const registered = JSON.parse(await execute(command, fixture.root, fixture.env));
      if (mode !== "ready") return registered;
      const seeded = await seedArtifactIndex(database, owner, project?.id ?? null);
      await writeFile(
        join(fixture.root, "artifact-input.json"),
        JSON.stringify({ ...input, mode: "metadata", seeded }),
      );
      const metadata = JSON.parse(await execute(command, fixture.root, fixture.env));
      return {
        ...registered,
        ...metadata,
        privateLocation: registered.privateLocation || metadata.privateLocation,
      };
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

const artifactConsumer = `import { readFile } from 'node:fs/promises';
import { TitanClient } from '@titan/sdk';
const input = JSON.parse(await readFile('artifact-input.json','utf8'));
const client = new TitanClient({origin:process.argv[2],contextId:input.contextId,timeoutMs:5000});
if (input.mode !== 'ready' && input.mode !== 'metadata') {
  let code = null;
  try { await client.call('artifacts.roots.register',input.root); }
  catch (error) { code = error.code; }
  console.log(JSON.stringify({code}));
} else if (input.mode === 'ready') {
  const saved = await client.call('artifacts.roots.register',input.root);
  const replay = await client.call('artifacts.roots.register',input.root);
  const root = await client.call('artifacts.roots.read',{id:saved.result.id});
  const roots = await client.call('artifacts.roots.list',{});
  console.log(JSON.stringify({same:saved.result.id===replay.result.id&&root.result.id===saved.result.id,
    rootListed:roots.result.some(entry=>entry.id===saved.result.id),
    privateLocation:JSON.stringify({saved,replay,root,roots}).includes(input.root.location)}));
} else {
  const artifact = await client.call('artifacts.read',{id:input.seeded.id});
  const listed = await client.call('artifacts.list',{search:'Review',mediaType:'text/markdown'});
  const revision = await client.call('artifacts.revisions.read',{id:input.seeded.id,revision:1});
  const text = JSON.stringify({artifact,listed,revision});
  console.log(JSON.stringify({
    artifact:artifact.result.id===input.seeded.id&&listed.result.some(entry=>entry.id===input.seeded.id),
    bytes:revision.result.bytes,checksum:revision.result.checksum===input.seeded.checksum,
    privateLocation:text.includes(input.root.location)||text.includes(input.seeded.location),
    privateObject:text.includes(input.seeded.objectKey)}));
}
`;
