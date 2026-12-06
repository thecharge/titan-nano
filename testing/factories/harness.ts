import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import type { Hooks } from "@opencode-ai/plugin";
import { harnessVerificationEnvironment } from "@titan/config";
import { HarnessClient, HarnessFiles, HarnessSettings } from "@titan/constants";
import { readResponseBytes } from "@titan/streams";
import type { HarnessChild, HarnessClientName } from "@titan/types";
import { workspaceRoot } from "./commands.ts";

export const harnessCases = Object.values(HarnessClient).map((client) => ({
  client,
  nativeCode: client === HarnessClient.t3code ? null : 0,
}));
async function harnessProcess(args: readonly string[], cwd: string, input = "") {
  const child = Bun.spawn(
    [process.execPath, resolve(workspaceRoot, "apps/server/src/main.ts"), ...args],
    {
      cwd,
      env: {},
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
      timeout: 10000,
    },
  );
  child.stdin.write(input);
  child.stdin.end();
  return captureHarness(child);
}
export async function harnessInstallation(client: HarnessClientName, origin: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-harness-"));
  const project = join(root, "project with spaces");
  const profile = join(root, "profile with spaces");
  await mkdir(project);
  await mkdir(profile);
  const config = join(profile, HarnessFiles[client][0]);
  await mkdir(dirname(config), { recursive: true });
  const original =
    client === "codex"
      ? 'model = "fixture-existing"\n'
      : JSON.stringify(
          client === "opencode" ? { model: "fixture-existing" } : { fixtureExisting: true },
        );
  await writeFile(config, original);
  try {
    const installed = await harnessProcess(
      ["client-install", client, origin, project, profile],
      project,
    );
    const saved = await readFile(config, "utf8");
    const startup = await harnessProcess(
      ["client-hook", project],
      project,
      JSON.stringify({ hook_event_name: "SessionStart", cwd: project }),
    );
    const after = await harnessProcess(
      ["client-hook", project],
      project,
      JSON.stringify({ hook_event_name: "PostToolUse", tool_name: "Bash", cwd: project }),
    );
    const off = await harnessProcess(["client-mode", "off", project], project);
    const silent = await harnessProcess(
      ["client-hook", project],
      project,
      JSON.stringify({ hook_event_name: "PostToolUse", cwd: project }),
    );
    const retry = await harnessProcess(
      ["client-install", client, origin, project, profile],
      project,
    );
    const retained = JSON.parse(
      (await harnessProcess(["client-mode", "status", project], project)).stdout,
    );
    await harnessProcess(["client-mode", "on", project], project);
    const titan = await harnessProcess(
      ["client-hook", project],
      project,
      JSON.stringify({
        hook_event_name: "PostToolUse",
        tool_name: "mcp__titan__about",
        cwd: project,
      }),
    );
    const foreign = await harnessProcess(
      ["client-hook", project],
      root,
      JSON.stringify({ hook_event_name: "PostToolUse", cwd: root }),
    );
    const files: Record<string, string | null> = {};
    for (const file of HarnessFiles[client]) {
      files[file] = await harnessFile(profile, file, root, origin);
    }
    const native = await inspectNativeHarness(client, profile, project);
    const plugin = await checkPlugin(client, profile, project);
    return {
      files,
      installed,
      saved,
      preserved: saved.includes(
        client === "codex" || client === "opencode" ? "fixture-existing" : "fixtureExisting",
      ),
      startup,
      after,
      off,
      silent,
      retry,
      retained,
      titan,
      foreign,
      native,
      plugin,
      skill: await readFile(join(project, HarnessSettings.skillFile), "utf8"),
    };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
async function inspectNativeHarness(client: HarnessClientName, profile: string, project: string) {
  if (client === "t3code") return { code: null, stdout: "not-run" };
  const command = {
    codex: ["codex", "mcp", "get", "titan", "--json"],
    claude: ["claude", "mcp", "get", "titan"],
    antigravity: ["agy", "mcp", "list"],
    opencode: ["opencode", "mcp", "list"],
  }[client];
  if (client === "opencode") await prepareOpenCode(profile);
  const binary = Bun.which(command[0] ?? "");
  if (!binary) throw new Error("OpenCode is not installed");
  const child = Bun.spawn([binary, ...command.slice(1)], {
    cwd: project,
    env: harnessVerificationEnvironment(profile),
    stdin: "pipe",
    stdout: "pipe",
    stderr: "pipe",
    timeout: 30000,
  });
  child.stdin.end();
  return captureHarness(child);
}
async function checkPlugin(client: HarnessClientName, profile: string, project: string) {
  if (client !== "opencode") return null;
  const module = await import(join(profile, ".config/opencode/plugins/titan.js"));
  const hooks: Hooks = await module.TitanMode({ directory: project });
  const system = { system: [] };
  await hooks["experimental.chat.system.transform"]?.(
    {
      model: {
        id: "fixture",
        providerID: "fixture",
        api: { id: "fixture", url: "http://127.0.0.1", npm: "fixture" },
        name: "Fixture",
        capabilities: {
          temperature: false,
          reasoning: false,
          attachment: false,
          toolcall: true,
          input: { text: true, audio: false, image: false, video: false, pdf: false },
          output: { text: true, audio: false, image: false, video: false, pdf: false },
        },
        cost: { input: 0, output: 0, cache: { read: 0, write: 0 } },
        limit: { context: 1024, output: 128 },
        status: "active",
        options: {},
        headers: {},
      },
    },
    system,
  );
  const output = { output: "original result", title: "fixture", metadata: {} };
  await hooks["tool.execute.after"]?.(
    { tool: "bash", sessionID: "fixture", callID: "fixture", args: {} },
    output,
  );
  await harnessProcess(["client-mode", "off", project], project);
  const disabled = { output: "original result", title: "fixture", metadata: {} };
  await hooks["tool.execute.after"]?.(
    { tool: "bash", sessionID: "fixture", callID: "fixture", args: {} },
    disabled,
  );
  return {
    system: system.system,
    output: output.output,
    disabled: disabled.output,
    foreign: Object.keys(await module.TitanMode({ directory: dirname(project) })).length,
  };
}
export async function rejectedHarness(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-harness-refused-"));
  const profile = join(root, "profile");
  const path = join(profile, ".t3/userdata/settings.json");
  await mkdir(dirname(path), { recursive: true });
  const original =
    mode === "malformed"
      ? "{"
      : JSON.stringify({ mcpServers: { titan: { url: "http://127.0.0.1:9000/mcp" } }, keep: true });
  await writeFile(path, original);
  if (mode === "symlink") {
    await rm(path);
    await writeFile(join(root, "private.json"), original);
    await symlink(join(root, "private.json"), path);
  }
  try {
    const result = await harnessProcess(
      [
        "client-install",
        "t3code",
        mode === "origin" ? "http://user:password@localhost:7733" : "http://127.0.0.1:7733",
        root,
        profile,
      ],
      root,
    );
    return { result, original, saved: await readFile(path, "utf8") };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function prepareOpenCode(profile: string) {
  const directory = join(profile, ".config/opencode");
  await writeFile(
    join(directory, "package.json"),
    JSON.stringify({ dependencies: { "@opencode-ai/plugin": "1.15.13" } }),
  );
  const child = Bun.spawn(
    [
      "npm",
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      "--cache",
      "/tmp/titan-v2-npm-cache",
    ],
    {
      cwd: directory,
      env: harnessVerificationEnvironment(profile),
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
      timeout: 30000,
    },
  );
  child.stdin.end();
  const result = await captureHarness(child);
  if (result.code !== 0) throw new Error(result.stderr);
}

async function captureHarness(child: HarnessChild) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35000);
  const stdout = readResponseBytes(new Response(child.stdout), 65536, controller.signal);
  const stderr = readResponseBytes(new Response(child.stderr), 65536, controller.signal);
  void stdout.catch(() => undefined);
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

export async function remoteHarnessConfiguration(origin: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-harness-remote-"));
  const profile = join(root, "profile");
  try {
    const result = await harnessProcess(
      ["client-install", "opencode", origin, root, profile],
      root,
    );
    const saved = JSON.parse(await readFile(join(profile, HarnessFiles.opencode[0]), "utf8"));
    return { result, server: saved.mcp.titan };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export function harnessSnapshot(value: unknown): unknown {
  if (typeof value === "string" && value.includes("\n")) return value.split("\n");
  if (Array.isArray(value)) return value.map(harnessSnapshot);
  if (value !== null && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, harnessSnapshot(entry)]),
    );
  return value;
}

async function harnessFile(
  profile: string,
  file: string,
  root: string,
  origin: string,
): Promise<string | null> {
  try {
    return (await readFile(join(profile, file), "utf8"))
      .replaceAll(root, "<fixture-root>")
      .replaceAll(workspaceRoot, "<titan-package>")
      .replaceAll(process.execPath, "<bun-executable>")
      .replaceAll(origin, "<titan-origin>")
      .replace(/titan_context=[a-f0-9-]{36}/g, "titan_context=<fixture-context>");
  } catch (error) {
    if (!(error instanceof Error) || !("code" in error) || error.code !== "ENOENT") throw error;
    return null;
  }
}
