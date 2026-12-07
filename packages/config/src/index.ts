import { constants as FileAccess } from "node:fs";
import { type FileHandle, lstat, open } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ContainerSettings,
  DashboardSettings,
  DeliveryDatabase,
  DeliverySettings,
  HarnessSettings,
  LeaseProof,
  McpClientSettings,
  PortableDocumentationSettings,
  ServerSettings,
} from "@titan/constants";
import { DeliveryMessages, LeaseProofMessages, ServerMessages } from "@titan/messages";
import {
  ContainerEngineSchema,
  LeaseProofArgumentsSchema,
  type LocalConfiguration,
  LocalConfigurationSchema,
  RuntimeConfigurationSchema,
} from "@titan/types";

export { checkOpenCodeVersion, harnessMcpUrl, mcpClientSetup } from "./mcp-clients.ts";

export function verificationDatabaseSchema() {
  return Bun.env.TITAN_VERIFICATION_SCHEMA;
}

export function verificationDatabaseUrl(schema = verificationDatabaseSchema()): string {
  if (schema === undefined) return DeliverySettings.database;
  if (!DeliveryDatabase.schemaPattern.test(schema))
    throw new Error(DeliveryMessages.verificationSchema);
  const url = new URL(DeliverySettings.database);
  url.pathname = DeliveryDatabase.path + schema;
  url.searchParams.set(DeliveryDatabase.schemaOption, DeliveryDatabase.searchPath + schema);
  return url.href;
}

export function leaseProofConfiguration(
  args: readonly string[],
  locate: (name: string) => string | null = (name) => Bun.which(name),
  configured = Bun.env.TITAN_PROOF_TOOLCHAIN,
): string {
  const parsed = LeaseProofArgumentsSchema.parse(args);
  if (parsed.length) return resolve(parsed[1]);
  if (configured) return resolve(configured);
  const tool = locate(LeaseProof.executable);
  if (!tool) throw new Error(LeaseProofMessages.toolMissing);
  return dirname(resolve(tool));
}

export function leaseProofEnvironment(): NodeJS.ProcessEnv {
  return {
    ...Bun.env,
    DOTNET_PROCESSOR_COUNT: LeaseProof.processors,
    DOTNET_SYSTEM_GLOBALIZATION_INVARIANT: LeaseProof.invariantGlobalization,
  };
}

export function clientVerificationEnvironment(home: string): NodeJS.ProcessEnv {
  return {
    PATH: Bun.env.PATH,
    HOME: home,
    XDG_CONFIG_HOME: home,
    USERPROFILE: home,
    APPDATA: home,
    LOCALAPPDATA: home,
    CODEX_HOME: home,
    CLAUDE_CONFIG_DIR: home,
  };
}

export function clientModelVerificationEnvironment(
  home: string,
  origin: string,
): NodeJS.ProcessEnv {
  return {
    ...clientVerificationEnvironment(home),
    ANTHROPIC_BASE_URL: origin,
    ANTHROPIC_API_KEY: McpClientSettings.fixtureCredential,
    GEMINI_API_KEY: McpClientSettings.fixtureCredential,
    GOOGLE_GEMINI_BASE_URL: origin,
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: McpClientSettings.enabled,
    DISABLE_AUTOUPDATER: McpClientSettings.enabled,
    DO_NOT_TRACK: McpClientSettings.enabled,
  };
}

export function containerEngine() {
  return ContainerEngineSchema.parse(
    Bun.env.TITAN_CONTAINER_ENGINE ?? ContainerSettings.defaultEngine,
  );
}

export function containerEnvironment() {
  return { ...Bun.env, DOCKER_BUILDKIT: ContainerSettings.builderMode };
}

export function configuration(): LocalConfiguration {
  return LocalConfigurationSchema.parse({
    databaseUrl: Bun.env.TITAN_DATABASE_URL,
    workspaceId: Bun.env.TITAN_WORKSPACE_ID,
    identityId: Bun.env.TITAN_OWNER_ID,
    workspaceName: Bun.env.TITAN_WORKSPACE_NAME,
    host: Bun.env.TITAN_HOST ?? ServerSettings.host,
    port: Bun.env.TITAN_PORT ?? ServerSettings.defaultPort,
    connections: Bun.env.TITAN_DATABASE_CONNECTIONS ?? 2,
  });
}

export async function fileConfiguration(path: string) {
  if (!(await lstat(resolve(path))).isFile()) throw new Error(ServerMessages.startupFailed);
  const file = await open(resolve(path), FileAccess.O_RDONLY | FileAccess.O_NOFOLLOW);
  try {
    if (!(await file.stat()).isFile()) throw new Error(ServerMessages.startupFailed);
    return await readConfiguration(file);
  } finally {
    await file.close();
  }
}

async function readConfiguration(file: FileHandle) {
  const buffer = Buffer.alloc(ServerSettings.configurationBytes + 1);
  let length = 0;
  while (length < buffer.length) {
    const read = await file.read(buffer, length, buffer.length - length);
    if (read.bytesRead === 0) break;
    length += read.bytesRead;
  }
  if (length > ServerSettings.configurationBytes) throw new Error(ServerMessages.startupFailed);
  return RuntimeConfigurationSchema.parse(JSON.parse(buffer.subarray(0, length).toString()));
}

export function verificationEnvironment(
  home: string,
  inherited: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  return {
    ...inherited,
    HOME: home,
    XDG_CONFIG_HOME: home,
    USERPROFILE: home,
    APPDATA: home,
    LOCALAPPDATA: home,
  };
}

export function documentationPaths() {
  return {
    root: resolve(Bun.env.TITAN_DOCUMENTATION_ROOT ?? DashboardSettings.documentRoot),
    manifest: resolve(DashboardSettings.documentManifest),
    source: resolve(),
    archive:
      Bun.env.TITAN_DOCUMENTATION_ROOT === undefined
        ? fileURLToPath(new URL(PortableDocumentationSettings.file, import.meta.url))
        : null,
  };
}

export * from "./lifecycle.ts";

export function harnessVerificationEnvironment(home: string): NodeJS.ProcessEnv {
  return {
    ...clientVerificationEnvironment(home),
    XDG_CONFIG_HOME: resolve(home, HarnessSettings.configDirectory),
    CODEX_HOME: resolve(home, HarnessSettings.codexDirectory),
    CLAUDE_CONFIG_DIR: undefined,
    OPENCODE_CONFIG_DIR: resolve(home, HarnessSettings.openCodeDirectory),
  };
}
