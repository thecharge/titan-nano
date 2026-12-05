import { dirname } from "node:path";
import { McpToolName, OperationName } from "@titan/constants";
import { CatalogResultSchema } from "@titan/types";
import { FixtureDatabase, newOwner, skill } from "./catalog.ts";
import { stageGuide } from "./documentation.ts";
import {
  closeFixtureResources,
  removeFixtureWorkspace,
  stopFixtureProcess,
} from "./fixture-cleanup.ts";
import { workspaceRoot } from "./paths.ts";
import { freePort } from "./ports.ts";
import { api, mcpClient } from "./server.ts";

export { workspaceRoot } from "./paths.ts";

export function commandFixture() {
  const identity = newOwner();
  const environment = {
    PATH: dirname(process.execPath),
    TITAN_DATABASE_URL: FixtureDatabase.url,
    TITAN_WORKSPACE_ID: identity.workspaceId,
    TITAN_OWNER_ID: identity.identityId,
    TITAN_WORKSPACE_NAME: "Command fixture",
    TITAN_PORT: String(freePort()),
  };
  return { identity, environment };
}

export function command(name: string, environment: Record<string, string>) {
  return Bun.spawn({
    cmd: [process.execPath, "run", "titan", name],
    cwd: workspaceRoot,
    env: environment,
    stdout: "pipe",
    stderr: "pipe",
    timeout: 5000,
    killSignal: "SIGTERM",
  });
}

export async function commandJourney() {
  const fixture = commandFixture();
  const child = command("serve", fixture.environment);
  let client: Awaited<ReturnType<typeof mcpClient>> | undefined;
  try {
    const reader = child.stdout.getReader();
    const ready = await reader.read();
    reader.releaseLock();
    if (!new TextDecoder().decode(ready.value).includes("Titan is listening"))
      throw new Error("The command server did not start.");
    const base = new URL(`http://127.0.0.1:${fixture.environment.TITAN_PORT}`);
    client = await mcpClient(base);
    const response = await api(base, OperationName.create, {
      requestKey: "command-journey",
      content: skill(),
    });
    const record = CatalogResultSchema.parse(await response.json()).result;
    const result = await client.callTool({
      name: McpToolName[OperationName.skillsRead],
      arguments: { id: record.id },
    });
    await client.close();
    client = undefined;
    child.kill("SIGTERM");
    return {
      ready: new TextDecoder().decode(ready.value),
      status: response.status,
      record,
      result,
      exit: await child.exited,
    };
  } finally {
    await closeFixtureResources([
      async () => client?.close(),
      () => stopFixtureProcess(child),
      () => removeFixtureWorkspace(fixture.identity.workspaceId),
    ]);
  }
}

export async function stageCommandGuide(): Promise<void> {
  await stageGuide("local-catalog-command", [
    "The command journey used real PostgreSQL and the installed MCP SDK.",
    "It checked configuration, startup, a catalog write, an MCP skill read, and shutdown.",
    "No model or external provider was called.",
  ]);
}
