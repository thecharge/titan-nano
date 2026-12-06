import { lstat, mkdir, open, realpath, rm } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { harnessMcpUrl } from "@titan/config";
import { HarnessClient, HarnessFiles, HarnessSettings, ServerSettings } from "@titan/constants";
import {
  codexConfiguration,
  HarnessMessages,
  harnessHookCommand,
  openCodeModePlugin,
  TitanModeSkill,
} from "@titan/messages";
import { atomicWrite, readFileBytes, readResponseBytes } from "@titan/streams";
import {
  HarnessActionSchema,
  type HarnessFileChange,
  HarnessHookSchema,
  HarnessHooksSchema,
  type HarnessInstallInput,
  HarnessInstallSchema,
  HarnessModeSchema,
  HarnessObjectSchema,
} from "@titan/types";

async function existing(path: string): Promise<string | null> {
  try {
    const info = await lstat(path);
    if (!info.isFile() || (await realpath(path)) !== path) throw new Error(HarnessMessages.unsafe);
    return (await readFileBytes(path, HarnessSettings.maximumBytes)).toString(
      HarnessSettings.encoding,
    );
  } catch (error) {
    if (
      error instanceof Error &&
      Reflect.get(error, HarnessSettings.errorCode) === HarnessSettings.missing
    )
      return null;
    throw error;
  }
}
async function directory(path: string): Promise<void> {
  try {
    const info = await lstat(path);
    if (!info.isDirectory() || (await realpath(path)) !== path)
      throw new Error(HarnessMessages.unsafe);
  } catch (error) {
    if (
      !(error instanceof Error) ||
      Reflect.get(error, HarnessSettings.errorCode) !== HarnessSettings.missing
    )
      throw error;
    await directory(dirname(path));
    await mkdir(path, { mode: HarnessSettings.directoryMode });
  }
}
function object(value: unknown): Record<string, unknown> {
  return HarnessObjectSchema.parse(value ?? {});
}
function json(value: unknown): string {
  return JSON.stringify(value, null, 2) + HarnessSettings.newline;
}
function mergedServer(previous: string | null, key: string, value: unknown): string {
  const current = object(previous === null ? {} : JSON.parse(previous));
  const servers = object(current[key]);
  if (servers.titan !== undefined && JSON.stringify(servers.titan) !== JSON.stringify(value))
    throw new Error(HarnessMessages.conflict);
  return json({ ...current, [key]: { ...servers, titan: value } });
}
function mergedHooks(previous: string | null, command: string): string {
  const current = object(previous === null ? {} : JSON.parse(previous));
  const hooks = HarnessHooksSchema.parse(current.hooks ?? {});
  for (const event of HarnessSettings.events) {
    const entries = hooks[event] ?? [];
    const entry = {
      hooks: [{ type: HarnessSettings.commandType, command, timeout: HarnessSettings.timeout }],
    };
    if (!entries.some((item) => JSON.stringify(item) === JSON.stringify(entry)))
      entries.push(entry);
    hooks[event] = entries;
  }
  return json({ ...current, hooks });
}
function codexConfig(previous: string | null, url: string): string {
  const current = previous ?? HarnessSettings.empty;
  const entry = object(object(Bun.TOML.parse(current)).mcp_servers).titan;
  if (entry !== undefined) {
    if (JSON.stringify(entry) !== JSON.stringify({ url }))
      throw new Error(HarnessMessages.conflict);
    return current;
  }
  return current + HarnessSettings.newline + codexConfiguration(url);
}
async function fileChange(path: string, content: string): Promise<HarnessFileChange> {
  await directory(dirname(path));
  const previous = await existing(path);
  if (previous !== null && previous !== content) throw new Error(HarnessMessages.conflict);
  return { path, previous, content };
}
async function changes(input: HarnessInstallInput, entry: string): Promise<HarnessFileChange[]> {
  const project = resolve(input.project);
  const profile = resolve(input.profile);
  const url = harnessMcpUrl(input);
  const paths = HarnessFiles[input.client].map((path) => join(profile, path));
  const first = paths[0];
  if (!first) throw new Error(HarnessMessages.failed);
  await directory(dirname(first));
  const previous = await existing(first);
  const configurations = {
    [HarnessClient.codex]: { url },
    [HarnessClient.claude]: { type: HarnessSettings.http, url },
    [HarnessClient.antigravity]: { serverUrl: url },
    [HarnessClient.opencode]: {
      type: HarnessSettings.remote,
      url,
      enabled: true,
      ...(ServerSettings.localHosts.has(new URL(input.origin).hostname) ? { oauth: false } : {}),
    },
    [HarnessClient.t3code]: { url },
  };
  const content =
    input.client === HarnessClient.codex
      ? codexConfig(previous, url)
      : mergedServer(
          previous,
          input.client === HarnessClient.opencode ? HarnessSettings.mcp : HarnessSettings.servers,
          configurations[input.client],
        );
  const result: HarnessFileChange[] = [{ path: first, previous, content }];
  result.push(await fileChange(join(project, HarnessSettings.skillFile), TitanModeSkill));
  const second = paths[1];
  if (second) result.push(await secondary(input, second, entry));
  return result;
}
async function secondary(
  input: HarnessInstallInput,
  path: string,
  entry: string,
): Promise<HarnessFileChange> {
  await directory(dirname(path));
  const previous = await existing(path);
  if (input.client === HarnessClient.opencode)
    return fileChange(
      path,
      openCodeModePlugin(
        JSON.stringify([process.execPath, entry, HarnessSettings.hook, resolve(input.project)]),
      ),
    );
  return {
    path,
    previous,
    content: mergedHooks(
      previous,
      harnessHookCommand(process.execPath, entry, resolve(input.project)),
    ),
  };
}
async function installHarness(input: unknown, entry: string) {
  const request = HarnessInstallSchema.parse(input);
  if (!HarnessSettings.safePath.test(process.execPath) || !HarnessSettings.safePath.test(entry))
    throw new Error(HarnessMessages.unsafe);
  const project = resolve(request.project);
  await directory(join(project, dirname(HarnessSettings.lock)));
  const lock = await open(
    join(project, HarnessSettings.lock),
    HarnessSettings.exclusive,
    HarnessSettings.fileMode,
  );
  try {
    const plan = await changes(request, entry);
    const mode = join(project, HarnessSettings.modeFile);
    const savedMode = await existing(mode);
    if (savedMode !== null) HarnessModeSchema.parse(JSON.parse(savedMode));
    for (const change of plan) await atomicWrite(change.path, change.content);
    if (savedMode === null)
      await atomicWrite(mode, json({ version: HarnessSettings.version, enabled: true }));
    return {
      client: request.client,
      project,
      profile: resolve(request.profile),
      files: plan.map((change) => change.path),
      notice: HarnessMessages.scope,
      hooks:
        request.client === HarnessClient.t3code || request.client === HarnessClient.antigravity
          ? HarnessMessages.providerHooks
          : true,
    };
  } finally {
    await lock.close();
    await rm(join(project, HarnessSettings.lock));
  }
}
async function harnessMode(action: string, project: string) {
  const selected = HarnessActionSchema.parse(action);
  const path = resolve(project, HarnessSettings.modeFile);
  await directory(dirname(path));
  if (selected !== HarnessSettings.status)
    await atomicWrite(
      path,
      json({ version: HarnessSettings.version, enabled: selected === HarnessSettings.on }),
    );
  return HarnessModeSchema.parse(
    JSON.parse(
      (await existing(path)) ?? json({ version: HarnessSettings.version, enabled: false }),
    ),
  );
}
async function harnessContext(project: string, event: unknown) {
  const hook = HarnessHookSchema.parse(event);
  const scope = relative(resolve(project), resolve(hook.cwd));
  if (isAbsolute(scope) || scope.startsWith(HarnessSettings.parent)) return {};
  const mode = await existing(resolve(project, HarnessSettings.modeFile));
  if (mode === null || !HarnessModeSchema.parse(JSON.parse(mode)).enabled) return {};
  if (hook.tool_name && HarnessSettings.toolPattern.test(hook.tool_name)) return {};
  return {
    hookSpecificOutput: {
      hookEventName: hook.hook_event_name,
      additionalContext: HarnessMessages.reminder,
    },
  };
}
export async function harnessCommand(args: readonly string[], entry: string): Promise<void> {
  if (args[0] === HarnessSettings.install && args.length === 5) {
    console.info(
      json(
        await installHarness(
          { client: args[1], origin: args[2], project: args[3], profile: args[4] },
          entry,
        ),
      ),
    );
    return;
  }
  if (args[0] === HarnessSettings.mode && args.length === 3 && args[1] && args[2]) {
    console.info(json(await harnessMode(args[1], args[2])));
    return;
  }
  if (args[0] === HarnessSettings.hook && args.length === 2 && args[1]) {
    const bytes = await readResponseBytes(
      new Response(Bun.stdin.stream()),
      HarnessSettings.maximumBytes,
      AbortSignal.timeout(HarnessSettings.timeout * 1000),
    );
    const event = bytes.byteLength
      ? JSON.parse(new TextDecoder().decode(bytes))
      : { hook_event_name: HarnessSettings.postTool, cwd: args[1] };
    console.info(json(await harnessContext(args[1], event)));
    return;
  }
  throw new Error(HarnessMessages.usage);
}
