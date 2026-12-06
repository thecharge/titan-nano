import { resolve } from "node:path";
import { Catalog } from "@titan/catalog";
import {
  aboutOrigin,
  configuration,
  fileConfiguration,
  installationRoot,
  mcpClientSetup,
} from "@titan/config";
import {
  CliCallSettings,
  HarnessSettings,
  Lifecycle,
  LifecycleCommands,
  McpClientSettings,
  ServerSettings,
} from "@titan/constants";
import {
  HarnessMessages,
  LifecycleMessages,
  McpClientMessages,
  ServerMessages,
} from "@titan/messages";
import { serveLocal, stopLocal } from "@titan/server";
import { Telemetry } from "@titan/telemetry";
import {
  LocalConfigurationSchema,
  McpClientSetupSchema,
  type RuntimeConfiguration,
} from "@titan/types";
import { SQL } from "bun";
import { bootstrap, ensureDatabase, savedInstallation } from "./bootstrap.ts";
import { runCliCall } from "./cli-call.ts";
import { doctor, inspectServer } from "./doctor.ts";

import { harnessCommand } from "./harness.ts";

async function main(): Promise<void> {
  const command = Bun.argv[2] ?? ServerSettings.serveCommand;
  if (command === ServerSettings.fileCommand) {
    if (Bun.argv.length !== 4 || !Bun.argv[3]) throw new Error(ServerMessages.commandInvalid);
    await start(await fileConfiguration(Bun.argv[3]));
    return;
  }
  if (
    [HarnessSettings.install, HarnessSettings.mode, HarnessSettings.hook].some(
      (name) => name === command,
    )
  ) {
    await harnessCommand(Bun.argv.slice(2), resolve(Bun.argv[1] ?? ServerSettings.empty));
    return;
  }
  if (command === McpClientSettings.command) {
    if (Bun.argv.length !== 5) throw new Error(McpClientMessages.usage);
    const input = McpClientSetupSchema.parse({ client: Bun.argv[3], origin: Bun.argv[4] });
    console.info(JSON.stringify(mcpClientSetup(input), null, McpClientSettings.jsonIndent));
    return;
  }
  if (command === CliCallSettings.command) {
    const result = await runCliCall(Bun.argv.slice(2));
    console.info(JSON.stringify(result, null, CliCallSettings.jsonIndent));
    return;
  }
  if (LifecycleCommands.has(command)) {
    await lifecycle(command);
    return;
  }
  if (command !== ServerSettings.serveCommand && command !== ServerSettings.configCommand) {
    throw new Error(ServerMessages.commandInvalid);
  }
  const settings = configuration();
  if (command === ServerSettings.configCommand) {
    console.info(ServerMessages.configurationChecked);
    return;
  }
  await start(settings);
}

async function start(settings: RuntimeConfiguration): Promise<void> {
  const identity = { workspaceId: settings.workspaceId, identityId: settings.identityId };
  const database = new SQL(settings.databaseUrl, {
    max: settings.connections,
    connectionTimeout: 5,
  });
  const catalog = new Catalog(database);
  let telemetry: Telemetry | undefined;
  try {
    await catalog.initialize();
    await catalog.initializeOwner(identity, settings.workspaceName);
    const activeTelemetry = new Telemetry(database);
    telemetry = activeTelemetry;
    const server = serveLocal(catalog, identity, activeTelemetry, settings.port, {
      host: settings.host,
      origin: ServerSettings.origin in settings ? settings.origin : null,
    });
    let stopping = false;
    const stop = async () => {
      if (stopping) return;
      stopping = true;
      await stopLocal(server, activeTelemetry, database);
    };
    const requestedStop = () =>
      stop().catch(() => {
        console.error(ServerMessages.shutdownFailed);
        process.exitCode = 1;
      });
    process.once(ServerSettings.interrupt, requestedStop);
    process.once(ServerSettings.terminate, requestedStop);
    console.info({ message: ServerMessages.ready, host: settings.host, port: settings.port });
  } catch (error) {
    try {
      await telemetry?.shutdown();
    } finally {
      await database.close();
    }
    throw error;
  }
}

async function lifecycle(command: string): Promise<void> {
  if (Bun.argv.length > 4) throw new Error(LifecycleMessages.usage);
  if (command === Lifecycle.about || command === Lifecycle.doctor) {
    const result =
      command === Lifecycle.about
        ? await inspectServer(aboutOrigin(Bun.argv[3]))
        : await doctor(Bun.argv[3]);
    console.info(JSON.stringify(result, null, Lifecycle.jsonIndent));
    if (result.status !== Lifecycle.running) process.exitCode = 1;
    return;
  }
  const settings =
    command === Lifecycle.bootstrap
      ? await bootstrap(Bun.argv[3])
      : await savedInstallation(Bun.argv[3]);
  if (command === Lifecycle.bootstrap) {
    console.info(LifecycleMessages.setupReady);
    return;
  }
  await ensureDatabase(installationRoot(Bun.argv[3]), settings);
  await start(
    LocalConfigurationSchema.parse({
      databaseUrl: settings.databaseUrl,
      workspaceId: settings.workspaceId,
      identityId: settings.identityId,
      workspaceName: settings.workspaceName,
      port: settings.port,
      host: ServerSettings.host,
      connections: 2,
    }),
  );
}
export async function runServerEntry(): Promise<void> {
  try {
    await main();
  } catch (error) {
    console.error(
      error instanceof Error &&
        Object.values(LifecycleMessages).some((message) => message === error.message)
        ? error.message
        : [HarnessSettings.install, HarnessSettings.mode, HarnessSettings.hook].some(
              (name) => name === Bun.argv[2],
            )
          ? HarnessMessages.failed
          : Bun.argv[2] === McpClientSettings.command
            ? McpClientMessages.usage
            : ServerMessages.startupFailed,
    );
    process.exitCode = 1;
  }
}

await runServerEntry();
