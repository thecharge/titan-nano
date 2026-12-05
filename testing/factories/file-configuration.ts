import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileConfiguration } from "@titan/config";
import { AboutResultSchema, CatalogListResultSchema } from "@titan/types";
import { commandFixture, workspaceRoot } from "./commands.ts";
import {
  closeFixtureResources,
  removeFixtureWorkspace,
  stopFixtureProcess,
} from "./fixture-cleanup.ts";
import { parentCommand } from "./local-command.ts";
import { mcpClient } from "./server.ts";

export async function configurationFileCase(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-file-configuration-"));
  try {
    const fixture = commandFixture();
    const port = Number(fixture.environment.TITAN_PORT);
    const content = {
      ...fixture.identity,
      databaseUrl: fixture.environment.TITAN_DATABASE_URL,
      workspaceName: "Checked file configuration",
      host: "127.0.0.1",
      port,
      connections: 2,
      ...(mode === "container" ? { host: "0.0.0.0", origin: `http://127.0.0.1:${port}` } : {}),
    };
    let path = join(root, "server.json");
    await writeFile(path, JSON.stringify(content));
    if (mode === "oversized") await writeFile(path, " ".repeat(65537));
    if (mode === "invalid") await writeFile(path, "{");
    if (mode === "unsafe") await writeFile(path, JSON.stringify({ ...content, host: "0.0.0.0" }));
    if (mode === "origin")
      await writeFile(
        path,
        JSON.stringify({ ...content, host: "0.0.0.0", origin: "http://outside.invalid" }),
      );
    if (mode === "link") {
      const target = join(root, "link.json");
      await symlink(path, target);
      path = target;
    }
    if (mode === "directory") {
      path = join(root, "directory");
      await mkdir(path);
    }
    return await fileConfiguration(path);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export async function fileServerJourney(mode: string) {
  const settings = await configurationFileCase(mode);
  const root = await mkdtemp(join(tmpdir(), "titan-file-start-"));
  const path = join(root, "server.json");
  await writeFile(path, JSON.stringify(settings));
  const child = Bun.spawn({
    cmd: [process.execPath, "apps/server/src/main.ts", "serve-config", path],
    cwd: workspaceRoot,
    stdout: "pipe",
    stderr: "pipe",
    timeout: 10000,
  });
  try {
    const reader = child.stdout.getReader();
    const ready = await reader.read();
    reader.releaseLock();
    if (!new TextDecoder().decode(ready.value).includes("Titan is listening"))
      throw new Error(await new Response(child.stderr).text());
    const client = await mcpClient(new URL(`http://127.0.0.1:${settings.port}`));
    try {
      const response = await client.callTool({ name: "about", arguments: {} });
      const skills = CatalogListResultSchema.parse(
        (await client.callTool({ name: "skills_list", arguments: {} })).structuredContent,
      ).result;
      child.kill("SIGTERM");
      return {
        workspaceId: settings.workspaceId,
        result: AboutResultSchema.parse(response.structuredContent).result,
        skills: skills.map((record) => ({ id: record.id, title: record.content.title })),
        exit: await child.exited,
      };
    } finally {
      await client.close();
    }
  } finally {
    await closeFixtureResources([
      () => stopFixtureProcess(child),
      () => removeFixtureWorkspace(settings.workspaceId),
      () => rm(root, { recursive: true, force: true }),
    ]);
  }
}

export async function invalidFileCommand(mode: string) {
  const child = Bun.spawn({
    cmd: [
      process.execPath,
      "apps/server/src/main.ts",
      "serve-config",
      ...(mode === "extra" ? ["/missing/config.json", "extra"] : []),
    ],
    cwd: workspaceRoot,
    stdout: "pipe",
    stderr: "pipe",
    timeout: 5000,
  });
  const output = await new Response(child.stdout).text();
  const errors = await new Response(child.stderr).text();
  return { exit: await child.exited, output, redacted: !errors.includes("postgres://") };
}

export async function sourceFileCommand(mode: string) {
  if (mode === "missing")
    return { ...(await parentCommand(["entry", "serve-config"])), workspaceId: null };
  if (mode === "extra")
    return {
      ...(await parentCommand(["entry", "serve-config", "/missing", "extra"])),
      workspaceId: null,
    };
  const settings = await configurationFileCase(mode);
  const root = await mkdtemp(join(tmpdir(), "titan-source-file-start-"));
  try {
    const path = join(root, "server.json");
    await writeFile(path, JSON.stringify(settings));
    return {
      ...(await parentCommand(["entry", "serve-config", path])),
      workspaceId: settings.workspaceId,
    };
  } finally {
    await closeFixtureResources([
      () => removeFixtureWorkspace(settings.workspaceId),
      () => rm(root, { recursive: true, force: true }),
    ]);
  }
}
