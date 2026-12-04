import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ContainerSettings,
  DashboardSettings,
  HarnessSettings,
  McpClientSettings,
  PortableDocumentationSettings,
  ServerSettings,
} from "@titan/constants";
import {
  ContainerEngineSchema,
  type LocalConfiguration,
  LocalConfigurationSchema,
} from "@titan/types";

export { mcpClientSetup } from "./mcp-clients.ts";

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
