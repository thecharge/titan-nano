import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { verificationEnvironment } from "@titan/config";
import { ServerSettings } from "@titan/constants";
import { mapCapped, readResponseBytes } from "@titan/streams";
import { closeAdmission, configureAdmission } from "./admission.ts";
import { scriptContent, scriptLanguages, templateContent, templateFormats } from "./authoring.ts";
import { workspaceRoot } from "./commands.ts";
import { withWriter, writableContents } from "./item-writers.ts";
import { sdkContinuityFixture } from "./sdk-continuity.ts";
import { serverFixture } from "./server.ts";

export async function sdkConsumerFixture() {
  const root = await mkdtemp(join(tmpdir(), "titan-sdk-consumer-"));
  const home = join(root, "home");
  await mkdir(home);
  const env = verificationEnvironment(home);
  try {
    await execute([process.execPath, "run", "build:sdk"], workspaceRoot, env);
    await execute(
      [process.execPath, "pm", "pack", "--ignore-scripts", "--destination", root],
      join(workspaceRoot, "dist/sdk"),
      env,
    );
    await execute(
      [process.execPath, "pm", "pack", "--ignore-scripts", "--destination", root],
      join(workspaceRoot, "packages/types/node_modules/zod"),
      env,
    );
    const sdk = await readFile(join(root, "titan-sdk-0.2.0-alpha.1.tgz"));
    const zod = await readFile(join(root, "zod-4.6.7.tgz"));
    const server = Bun.serve({
      hostname: ServerSettings.host,
      port: 0,
      fetch(request) {
        const path = decodeURIComponent(new URL(request.url).pathname);
        if (path === "/sdk.tgz") return new Response(sdk);
        if (path === "/zod.tgz") return new Response(zod);
        if (path === "/@titan/sdk")
          return Response.json(
            metadata("@titan/sdk", "0.2.0-alpha.1", new URL("/sdk.tgz", request.url).href, sdk, {
              zod: "4.6.7",
            }),
          );
        if (path === "/zod")
          return Response.json(
            metadata("zod", "4.6.7", new URL("/zod.tgz", request.url).href, zod, {}),
          );
        return new Response(null, { status: 404 });
      },
    });
    try {
      await writeFile(
        join(root, "package.json"),
        JSON.stringify({ private: true, type: "module" }),
      );
      await execute(
        [
          "npm",
          "install",
          "@titan/sdk@0.2.0-alpha.1",
          "--ignore-scripts",
          "--no-audit",
          "--no-fund",
          "--registry",
          server.url.origin,
        ],
        root,
        env,
      );
    } finally {
      await server.stop(true);
    }
    await writeFile(join(root, "consumer.mjs"), consumerSource);
    await writeFile(join(root, "consumer.mts"), typeConsumerSource);
    return { root, env };
  } catch (error) {
    await rm(root, { recursive: true, force: true });
    throw error;
  }
}

export async function installedSdkReadme(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
  origin: string,
) {
  const text = await readFile(join(fixture.root, "node_modules/@titan/sdk/README.md"), "utf8");
  const code = /```typescript\n([\s\S]*?)\n```/.exec(text)?.[1];
  if (!code) throw new Error("The installed SDK has no quick start code.");
  await writeFile(join(fixture.root, "quick-start.mjs"), code);
  return JSON.parse(
    await execute(
      [runtime === "bun" ? process.execPath : "node", "quick-start.mjs", origin],
      fixture.root,
      fixture.env,
    ),
  );
}

function metadata(
  name: string,
  version: string,
  tarball: string,
  bytes: Buffer,
  dependencies: Record<string, string>,
) {
  return {
    name,
    "dist-tags": { latest: version },
    versions: {
      [version]: {
        name,
        version,
        dependencies,
        dist: {
          tarball,
          integrity: `sha512-${createHash("sha512").update(bytes).digest("base64")}`,
        },
      },
    },
  };
}

export async function execute(cmd: string[], cwd: string, env: NodeJS.ProcessEnv) {
  const child = Bun.spawn({ cmd, cwd, env, stdout: "pipe", stderr: "pipe", timeout: 30000 });
  const outputRead = readResponseBytes(new Response(child.stdout), 65536);
  const errorRead = readResponseBytes(new Response(child.stderr), 65536);
  const output = new TextDecoder().decode(await outputRead);
  const errors = new TextDecoder().decode(await errorRead);
  if ((await child.exited) !== 0) throw new Error(output + errors);
  return output;
}

export async function installedSdkCall(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
  origin: string,
) {
  return JSON.parse(
    await execute(
      [runtime === "bun" ? process.execPath : "node", "consumer.mjs", origin],
      fixture.root,
      fixture.env,
    ),
  );
}
export async function installedSdkSettings(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
  origin: string,
) {
  return JSON.parse(
    await execute(
      [runtime === "bun" ? process.execPath : "node", "consumer.mjs", origin, "settings"],
      fixture.root,
      fixture.env,
    ),
  );
}

async function installedSdkAdmission(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
  origin: string,
) {
  return JSON.parse(
    await execute(
      [runtime === "bun" ? process.execPath : "node", "consumer.mjs", origin, "admission"],
      fixture.root,
      fixture.env,
    ),
  );
}

export async function installedAdmissionJourney(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
) {
  const service = await serverFixture();
  try {
    await configureAdmission(service, 2);
    return await installedSdkAdmission(fixture, runtime, service.server.url.origin);
  } finally {
    await closeAdmission(service);
  }
}

export async function installedSdkContinuity(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
  mode: string,
) {
  const service = await sdkContinuityFixture(mode);
  try {
    const output = JSON.parse(
      await execute(
        [
          runtime === "bun" ? process.execPath : "node",
          "consumer.mjs",
          service.origin,
          "watch",
          service.after,
        ],
        fixture.root,
        fixture.env,
      ),
    );
    return {
      same: output.ids.join() === service.expected.join(),
      connections: service.cursors.length,
      resumed: service.cursors[1] === output.sequences[0],
    };
  } finally {
    await service.close();
  }
}

export async function installedSdkSupport(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
  origin: string,
) {
  return JSON.parse(
    await execute(
      [runtime === "bun" ? process.execPath : "node", "consumer.mjs", origin, "support"],
      fixture.root,
      fixture.env,
    ),
  );
}

export async function installedSdkTypes(fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>) {
  return execute(
    [
      process.execPath,
      join(workspaceRoot, "node_modules/typescript/bin/tsc"),
      "--strict",
      "--noEmit",
      "--target",
      "esnext",
      "--module",
      "nodenext",
      "--moduleResolution",
      "nodenext",
      "consumer.mts",
    ],
    fixture.root,
    fixture.env,
  );
}

export async function removeSdkConsumer(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>> | undefined,
) {
  if (fixture === undefined) return;
  await rm(fixture.root, { recursive: true, force: true });
}

const consumerSource = `import { TitanClient } from '@titan/sdk';
const client = new TitanClient({origin: process.argv[2], timeoutMs:5000});
if (process.argv[3] === 'writers' || process.argv[3] === 'writer-replay') {
  const {readFile} = await import('node:fs/promises');
  const input = JSON.parse(await readFile('writer.json','utf8'));
  if (process.argv[3] === 'writer-replay') {
    let refused = 'missing';
    try { await client.call('catalog.update',input); } catch(error) { refused=error.code; }
    console.log(JSON.stringify({refused}));
  } else {
    const before = await client.call('events.read',{});
    const edited = await client.call('catalog.update',input);
    const replay = await client.call('catalog.update',input);
    const read = await client.call('catalog.get',{id:input.id});
    let sharing = 'missing';
    try {await client.call('catalog.update',{...input,expectedRevision:edited.result.revision,requestKey:'writer-sharing',content:{...input.content,access:{...input.content.access,readers:[crypto.randomUUID()]}}});}
    catch(error) {sharing=error.code;}
    const stream = client.events({after:before.result.cursor});
    try {
      const event = await stream.next();
      console.log(JSON.stringify({read:read.result.revision===edited.result.revision,replay:JSON.stringify(edited)===JSON.stringify(replay),event:event.value.entryId===input.id&&event.value.revision===edited.result.revision,sharing}));
    } finally {await stream.return();}
  }
} else if (process.argv[3] === 'admission') {
  const limited = new TitanClient({origin:process.argv[2],maxAttempts:1,timeoutMs:5000});
  const results = [];
  for (let index=0;index<3;index++) {
    try {await limited.call('catalog.list',{});results.push('ok');}
    catch(error) {results.push(error.code);}
  }
  console.log(JSON.stringify(results));
} else if (process.argv[3] === 'authoring') {
  const {readFile} = await import('node:fs/promises');
  const content = JSON.parse(await readFile('authoring.json','utf8'));
  const scripts = [];
  const templates = [];
  for (const draft of content.scripts) {
    const saved = await client.call('catalog.create',{requestKey:crypto.randomUUID(),content:draft});
    const read = await client.call('catalog.get',{id:saved.result.id});
    scripts.push(read.result.content.language);
    await client.call('catalog.delete',{id:saved.result.id,expectedRevision:1,requestKey:crypto.randomUUID()});
  }
  for (const draft of content.templates) {
    const saved = await client.call('catalog.create',{requestKey:crypto.randomUUID(),content:draft});
    const input = {id:saved.result.id,revision:1,values:{status:'done',count:2,ready:true}};
    const rendered = await client.call('templates.render',input);
    const missing = await client.call('templates.render',{...input,values:{}});
    templates.push({format:draft.format,text:rendered.result.text,missing:missing.result.missing.length});
    await client.call('catalog.delete',{id:saved.result.id,expectedRevision:1,requestKey:crypto.randomUUID()});
  }
  console.log(JSON.stringify({scripts,templates}));
} else if (process.argv[3] === 'watch') {
  const stream = client.watchEvents({after:process.argv[4]});
  try {
    const first = await stream.next();
    const second = await stream.next();
    console.log(JSON.stringify({ids:[first.value.entryId,second.value.entryId],sequences:[first.value.sequence,second.value.sequence]}));
  } finally {await stream.return();}
} else if (process.argv[3] === 'components') {
  const results = [];
  for (const type of ['api','mcp-http','mcp-stdio','script']) {
    const content = {kind:'component',schemaVersion:1,title:'Installed '+type,instructions:'Read the contract before use.',connection:{type,endpoint:type==='api'||type==='mcp-http'?'https://example.invalid/mcp':'',command:type==='mcp-stdio'?'missing-fixture-program':'',args:[],language:type==='script'?'missing-language':'',code:type==='script'?'fixture':'',timeoutMs:30000,concurrency:1},settings:[],routes:[]};
    const saved = await client.call('catalog.create',{requestKey:crypto.randomUUID(),content});
    const read = await client.call('catalog.get',{id:saved.result.id});
    const found = await client.call('catalog.list',{kind:'component',search:content.title});
    results.push({type,same:read.result.digest===saved.result.digest,found:found.result.some(item=>item.id===saved.result.id)});
  }
  console.log(JSON.stringify(results));
} else if (process.argv[3] === 'support') {
  const report = await client.call('support.prepare', {kind:'bug',title:'Installed SDK report',details:'password=synthetic-only',platform:'linux',harness:'SDK fixture'});
  const security = await client.call('support.prepare', {kind:'security',title:'Private report',details:'synthetic-only',platform:'linux',harness:'SDK fixture'});
  console.log(JSON.stringify({masked:report.result.redactions>0&&!report.result.body.includes('synthetic-only'),unpublished:report.result.published===false,private:security.result.body===''&&!security.result.url.includes('synthetic-only')}));
} else if (process.argv[3] === 'renew') {
  const skill = await client.call('catalog.create',{requestKey:crypto.randomUUID(),content:{kind:'skill',title:'Installed renewal skill',instructions:'Keep the task claim current.',dependencies:[]}});
  const workflow = await client.call('catalog.create',{requestKey:crypto.randomUUID(),content:{kind:'workflow',title:'Installed renewal workflow',steps:[{key:'check',skill:{id:skill.result.id,revision:1},persona:null,after:[]}]}});
  const started = await client.call('runs.start',{requestKey:crypto.randomUUID(),workflow:{id:workflow.result.id,revision:1},brief:'Check claim renewal from the installed SDK.'});
  const sessionId = crypto.randomUUID();
  const claimed = await client.call('runs.claim',{id:started.result.id,expectedRevision:1,requestKey:crypto.randomUUID(),step:'check',sessionId,harness:'Installed SDK',leaseSeconds:1});
  const input = {id:claimed.result.id,expectedRevision:claimed.result.revision,requestKey:crypto.randomUUID(),step:'check',sessionId,token:claimed.result.steps[0].token,leaseSeconds:300};
  const renewed = await client.call('runs.renew',input);
  const replay = await client.call('runs.renew',input);
  const result = await client.call('runs.finish',{id:input.id,step:input.step,sessionId,token:input.token,expectedRevision:renewed.result.revision,requestKey:crypto.randomUUID(),success:true,output:'The installed SDK renewed its active claim.'});
  console.log(JSON.stringify({extended:renewed.result.steps[0].expiresAt>claimed.result.steps[0].expiresAt,replay:replay.result.revision===renewed.result.revision,attempts:renewed.result.steps[0].attempts,state:result.result.state}));
 } else if (process.argv[3] === 'projects') {
  const other = new TitanClient({origin:process.argv[2],timeoutMs:5000});
  const before = await client.call('projects.events',{topic:'projects'});
  const input = {name:'Installed project',description:'Check project spaces.',requestKey:crypto.randomUUID()};
  const created = await client.call('projects.create',input);
  const replay = await client.call('projects.create',input);
  const project = created.result;
  const updated = await client.call('projects.update',{id:project.id,expectedRevision:1,requestKey:crypto.randomUUID(),name:project.name,description:project.description,members:project.members,active:true});
  const read = await client.call('projects.read',{id:project.id});
  const people = await client.call('projects.people',{id:project.id,limit:1});
  const history = await client.call('projects.history',{id:project.id});
  const page = await client.call('projects.list',{search:project.name,limit:1});
  await client.call('projects.select',{expectedRevision:0,requestKey:crypto.randomUUID(),projectId:project.id});
  const selection = await client.call('projects.selection',{});
  const isolated = await other.call('projects.selection',{});
  const item = await client.call('catalog.create',{requestKey:crypto.randomUUID(),content:{kind:'skill',title:'Installed project skill',instructions:'Keep this skill in its selected project.',dependencies:[],access:{projectId:project.id,readers:[]}}});
  let hidden = 'missing';
  try {await other.call('catalog.get',{id:item.result.id});} catch(error) {hidden=error.code;}
  const contexts = await client.call('projects.contexts',{});
  const released = await client.call('projects.release',{requestKey:crypto.randomUUID(),expectedRevision:1});
  const contextHistory = await client.call('projects.contextHistory',{contextId:client.contextId});
  let cleared = 'missing';
  try {await client.call('catalog.get',{id:item.result.id});} catch(error) {cleared=error.code;}
  let stale = 'missing';
  try {await client.call('projects.select',{expectedRevision:1,requestKey:crypto.randomUUID(),projectId:project.id});} catch(error) {stale=error.code;}
  const stream=client.events({topic:'projects',after:before.result.cursor});
  try {const event=await stream.next();console.log(JSON.stringify({version:read.result.revision,updated:updated.result.revision,history:history.result.map(record=>record.revision),page:page.result.length,people:people.result.length===1&&Object.keys(people.result[0]).length===4&&people.result[0].name.length>0,replay:replay.result.id===project.id,selected:selection.result.projectId===project.id,isolated:isolated.result.projectId===null&&client.contextId!==other.contextId,listed:contexts.result.some(record=>record.contextId===client.contextId),contextHistory:contextHistory.result.map(record=>record.revision),released:!released.result.active&&released.result.projectId===null,hidden,cleared,stale,event:event.value.entryId===project.id}));}
  finally {await stream.return();}
} else if (process.argv[3] === 'people') {
  const before = await client.call('people.events',{topic:'people'});
  const input = {identityId:crypto.randomUUID(),expectedRevision:0,requestKey:crypto.randomUUID(),name:'Installed member',role:'editor',active:true,bindings:[]};
  const created = await client.call('people.update',input);
  const replay = await client.call('people.update',input);
  const updated = await client.call('people.update',{...input,expectedRevision:1,requestKey:crypto.randomUUID(),role:'reader'});
  const read = await client.call('people.read',{identityId:input.identityId});
  const history = await client.call('people.history',{identityId:input.identityId});
  const page = await client.call('people.list',{limit:1});
  let conflict = 'missing';
  try { await client.call('people.update',{...input,requestKey:crypto.randomUUID()}); } catch(error) { conflict=error.code; }
  const stream = client.events({topic:'people',after:before.result.cursor});
  try { const next = await stream.next(); console.log(JSON.stringify({version:read.result.revision,role:updated.result.role,history:history.result.map(record=>record.revision),page:page.result.length,event:next.value.entryId===input.identityId,replay:JSON.stringify(created)===JSON.stringify(replay),conflict})); }
  finally {await stream.return();}
} else if (process.argv[3] === 'settings') {
  const before = await client.call('settings.read', {});
  const values = {...before.result.values, dashboardPageSize: before.result.values.dashboardPageSize === 13 ? 14 : 13};
  const preview = await client.call('settings.preview', {expectedRevision:before.result.revision,values});
  const input = {expectedRevision:before.result.revision,requestKey:crypto.randomUUID(),values};
  const saved = await client.call('settings.update', input);
  const retry = await client.call('settings.update', input);
  const history = await client.call('settings.history', {limit:1});
  console.log(JSON.stringify({same:JSON.stringify(saved)===JSON.stringify(retry),preview:preview.result.changed.includes('dashboardPageSize'),saved:history.result[0].revision===saved.result.revision}));
} else {
const about = await client.call('about', {});
const discovery = await client.call('capabilities.list', {});
const before = await client.call('events.read', {});
const created = await client.call('catalog.create', {requestKey:crypto.randomUUID(),content:{kind:'skill',title:'Installed SDK fixture',instructions:'Read the latest test results.',dependencies:[]}});
const read = await client.call('skills.read', {id:created.result.id});
const stream = client.events({after:before.result.cursor});
try { const next = await stream.next(); console.log(JSON.stringify({same:discovery.result.capabilities.some(entry=>entry.tool==='capabilities_list'&&entry.available)&&read.result.id===created.result.id&&about.result.dashboardUrl===new URL("/dashboard",process.argv[2]).href,event:next.value.entryId===created.result.id})); }
finally {await stream.return();}
}
`;

export async function installedSdkWriters(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
) {
  return mapCapped(writableContents, 1, (content) =>
    withWriter(content, async (writer) => {
      const request = {
        id: writer.shared.id,
        expectedRevision: writer.shared.revision,
        requestKey: "installed-writer-edit",
        content: { ...writer.shared.content, title: "Changed through the installed SDK" },
      };
      await writeFile(join(fixture.root, "writer.json"), JSON.stringify(request));
      const command = [
        runtime === "bun" ? process.execPath : "node",
        "consumer.mjs",
        writer.server.url.origin,
      ];
      const result = JSON.parse(await execute([...command, "writers"], fixture.root, fixture.env));
      const edited = await writer.catalog.get(writer.identity, { id: writer.shared.id });
      await writer.catalog.update(writer.identity, {
        id: edited.id,
        expectedRevision: edited.revision,
        requestKey: "revoke-installed-writer",
        content: {
          ...edited.content,
          access: { projectId: null, readers: [writer.peer.identityId], writers: [] },
        },
      });
      const denied = JSON.parse(
        await execute([...command, "writer-replay"], fixture.root, fixture.env),
      );
      return { kind: content.kind, ...result, ...denied };
    }),
  );
}

const typeConsumerSource = `import { TitanClient, type OperationInput, type OperationOutput } from '@titan/sdk';
const input: OperationInput<'catalog.list'> = {};
const client = new TitanClient({origin:'http://127.0.0.1:7733'});
const result: OperationOutput<'catalog.list'> = await client.call('catalog.list', input);
void result;
const settings = await client.call('settings.read', {});
const preview: OperationOutput<'settings.preview'> = await client.call('settings.preview', {expectedRevision:settings.result.revision,values:settings.result.values});
void preview;
const discovery: OperationOutput<'capabilities.list'> = await client.call('capabilities.list', {search:'skills',limit:1});
void discovery;
const report: OperationOutput<'support.prepare'> = await client.call('support.prepare', {kind:'bug',title:'Report',details:'Description',platform:'macos',harness:'SDK'});
void report;
const components: OperationOutput<'catalog.list'> = await client.call('catalog.list',{kind:'component'});
void components;
const roots: OperationOutput<'artifacts.roots.list'> = await client.call('artifacts.roots.list',{limit:2});
void roots;
const rootInput: OperationInput<'artifacts.roots.register'> = {requestKey:'typed-root',scope:'user',ownerId:'10000000-0000-4000-8000-000000000001',projectId:null,location:'/tmp/checked-root'};
void rootInput;
const artifacts: OperationOutput<'artifacts.list'> = await client.call('artifacts.list',{search:'Review',mediaType:'text/markdown'});
void artifacts;
const watched = client.watchEvents({after:'0'},new AbortController().signal);
await watched.return();
const nativeScript: OperationInput<'catalog.create'> = {requestKey:'typed-script',content:{kind:'script',schemaVersion:1,title:'Script',instructions:'Read first.',language:'python',code:'print(1)'}};
void nativeScript;
const renderedTemplate: OperationOutput<'templates.render'> = await client.call('templates.render',{id:'10000000-0000-4000-8000-000000000001',revision:1,values:{status:'done'}});
void renderedTemplate;
const member: OperationOutput<'people.me'> = await client.call('people.me',{});
void member;
const members = client.events({topic:'people',after:'0'},new AbortController().signal);
await members.return();
const renewed: OperationOutput<'runs.renew'> = await client.call('runs.renew',{id:'10000000-0000-4000-8000-000000000001',expectedRevision:2,requestKey:'renew',step:'check',sessionId:'10000000-0000-4000-8000-000000000002',token:'10000000-0000-4000-8000-000000000003',leaseSeconds:60});
void renewed;
`;

export async function installedSdkRenewal(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
  origin: string,
) {
  return JSON.parse(
    await execute(
      [runtime === "bun" ? process.execPath : "node", "consumer.mjs", origin, "renew"],
      fixture.root,
      fixture.env,
    ),
  );
}

export async function installedSdkAuthoring(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
  origin: string,
) {
  await writeFile(
    join(fixture.root, "authoring.json"),
    JSON.stringify({
      scripts: scriptLanguages.map(scriptContent),
      templates: templateFormats.map(templateContent),
    }),
  );
  return JSON.parse(
    await execute(
      [runtime === "bun" ? process.execPath : "node", "consumer.mjs", origin, "authoring"],
      fixture.root,
      fixture.env,
    ),
  );
}

export async function installedSdkComponents(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
  origin: string,
) {
  return JSON.parse(
    await execute(
      [runtime === "bun" ? process.execPath : "node", "consumer.mjs", origin, "components"],
      fixture.root,
      fixture.env,
    ),
  );
}

export async function installedSdkPeople(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
  origin: string,
) {
  return JSON.parse(
    await execute(
      [runtime === "bun" ? process.execPath : "node", "consumer.mjs", origin, "people"],
      fixture.root,
      fixture.env,
    ),
  );
}

export async function installedSdkProjects(
  fixture: Awaited<ReturnType<typeof sdkConsumerFixture>>,
  runtime: string,
  origin: string,
) {
  return JSON.parse(
    await execute(
      [runtime === "bun" ? process.execPath : "node", "consumer.mjs", origin, "projects"],
      fixture.root,
      fixture.env,
    ),
  );
}
