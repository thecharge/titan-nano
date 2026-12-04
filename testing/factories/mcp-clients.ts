import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  clientModelVerificationEnvironment,
  clientVerificationEnvironment,
  mcpClientSetup,
} from "@titan/config";
import { readResponseBytes } from "@titan/streams";
import type { McpClientName } from "@titan/types";
import { workspaceRoot } from "./commands.ts";

export const clientSetupCases = [
  { client: "codex" as const, origin: "http://127.0.0.1:7733", binary: "codex" },
  { client: "claude" as const, origin: "http://localhost:7733", binary: "claude" },
  { client: "antigravity" as const, origin: "http://[::1]:7733", binary: "agy" },
];

export const invalidClientSetupCases = [
  { client: "unknown", origin: "http://localhost:7733" },
  { client: "codex", origin: "http://example.invalid" },
  { client: "claude", origin: "http://user:password@localhost:7733" },
  { client: "antigravity", origin: "http://localhost:7733/private" },
  { client: "codex", origin: "http://localhost:7733/?token=fixture" },
  { client: "claude", origin: "http://localhost:7733/#fixture" },
];

export async function isolatedClientCommand(
  args: readonly string[],
  home: string,
  timeout = 15000,
  modelOrigin?: string,
) {
  const environment =
    modelOrigin === undefined
      ? clientVerificationEnvironment(home)
      : clientModelVerificationEnvironment(home, modelOrigin);
  const binary = Bun.which(args[0] ?? "", { PATH: environment.PATH ?? "" });
  if (binary === null) throw new Error("The required installed MCP client is missing.");
  const child = Bun.spawn([binary, ...args.slice(1)], {
    cwd: home,
    env: environment,
    stdin: "ignore",
    stdout: "pipe",
    stderr: "pipe",
    timeout,
    killSignal: "SIGKILL",
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const stdout = readResponseBytes(new Response(child.stdout), 262144, controller.signal);
  void stdout.catch(() => undefined);
  const stderr = readResponseBytes(new Response(child.stderr), 262144, controller.signal);
  void stderr.catch(() => undefined);
  try {
    return {
      code: await child.exited,
      stdout: new TextDecoder().decode(await stdout),
      stderr: new TextDecoder().decode(await stderr),
    };
  } finally {
    clearTimeout(timer);
    controller.abort();
    if (child.exitCode === null) child.kill("SIGKILL");
    await child.exited;
  }
}

export async function installedClientRegistration(client: McpClientName) {
  const home = await mkdtemp(join(tmpdir(), "titan-mcp-client-"));
  const setup = mcpClientSetup({ client, origin: "http://127.0.0.1:7733" });
  try {
    const version = await isolatedClientCommand([setup.registration[0] ?? "", "--version"], home);
    const existing = await isolatedClientCommand(
      setup.registration.map((argument) => (argument === "titan" ? "fixture-existing" : argument)),
      home,
    );
    const registered = await isolatedClientCommand(setup.registration, home);
    const inspected = await isolatedClientCommand(setup.inspection, home);
    const preserved = await isolatedClientCommand(
      setup.inspection.map((argument) => (argument === "titan" ? "fixture-existing" : argument)),
      home,
    );
    return { client, version, existing, registered, inspected, preserved, url: setup.url };
  } finally {
    await rm(home, { recursive: true, force: true });
  }
}

export async function clientSetupCommand(client: string, origin: string) {
  const child = Bun.spawn([process.execPath, "run", "titan", "client-config", client, origin], {
    cwd: workspaceRoot,
    env: {},
    stdout: "pipe",
    stderr: "ignore",
    timeout: 5000,
  });
  return { code: await child.exited, text: await new Response(child.stdout).text() };
}
