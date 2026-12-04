import { lstat, mkdir, open, realpath, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { bootstrapEnvironment, containerEnvironment, installationRoot } from "@titan/config";
import { ContainerSettings, Lifecycle, LifecycleContainer, Text } from "@titan/constants";
import { LifecycleMessages } from "@titan/messages";
import { atomicWrite, readFileBytes, readResponseBytes } from "@titan/streams";
import {
  ContainerLabelsSchema,
  type SavedInstallation,
  SavedInstallationSchema,
} from "@titan/types";

async function directory(path: string): Promise<void> {
  if (await exists(path)) {
    if ((await realpath(path)) !== path || !(await lstat(path)).isDirectory())
      throw new Error(LifecycleMessages.unsafePath);
    return;
  }
  await directory(dirname(path));
  await mkdir(path, { mode: Lifecycle.directoryMode });
}
async function exists(path: string): Promise<boolean> {
  try {
    await lstat(path);
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      Reflect.get(error, LifecycleContainer.errorCode) === LifecycleContainer.missing
    )
      return false;
    throw error;
  }
}
async function privateRoot(path: string): Promise<string> {
  const root = resolve(path);
  if (root.includes(LifecycleContainer.comma) || root.includes(Lifecycle.newline))
    throw new Error(LifecycleMessages.unsafePath);
  await directory(root);
  if (((await lstat(root)).mode & LifecycleContainer.privateBits) !== 0)
    throw new Error(LifecycleMessages.unsafePath);
  return root;
}
export async function savedInstallation(path?: string): Promise<SavedInstallation> {
  const requested = installationRoot(path);
  if (!(await exists(requested))) throw new Error(LifecycleMessages.configMissing);
  const root = await privateRoot(requested);
  const file = join(root, Lifecycle.configFile);
  if (!(await exists(file))) throw new Error(LifecycleMessages.configMissing);
  if (((await lstat(file)).mode & LifecycleContainer.privateBits) !== 0)
    throw new Error(LifecycleMessages.unsafePath);
  return SavedInstallationSchema.parse(
    JSON.parse((await readFileBytes(file, Lifecycle.maximumBytes)).toString()),
  );
}
export async function bootstrap(path?: string): Promise<SavedInstallation> {
  const root = await privateRoot(installationRoot(path));
  const lock = join(root, Lifecycle.lock);
  const handle = await open(lock, LifecycleContainer.writeExclusive, Lifecycle.fileMode).catch(
    () => {
      throw new Error(LifecycleMessages.locked);
    },
  );
  try {
    const settings = await prepare(root);
    await ensureDatabase(root, settings);
    return settings;
  } finally {
    await handle.close();
    await rm(lock);
  }
}
async function prepare(root: string): Promise<SavedInstallation> {
  if (await exists(join(root, Lifecycle.configFile))) return savedInstallation(root);
  const environment = bootstrapEnvironment();
  const password = crypto.randomUUID();
  const settings = SavedInstallationSchema.parse({
    version: 1,
    installationId: crypto.randomUUID(),
    workspaceId: crypto.randomUUID(),
    identityId: crypto.randomUUID(),
    workspaceName: LifecycleContainer.workName,
    port: environment.port,
    databasePort: environment.databasePort,
    engine: environment.engine,
    managedDatabase: environment.databaseUrl === undefined,
    databaseUrl:
      environment.databaseUrl ??
      LifecycleContainer.sqlPrefix +
        password +
        LifecycleContainer.sqlHost +
        environment.databasePort +
        LifecycleContainer.sqlDatabase,
  });
  for (const folder of Lifecycle.folders) await privateRoot(join(root, folder));
  await atomicWrite(
    join(root, Lifecycle.envFile),
    Lifecycle.postgresPassword + password + Lifecycle.newline,
  );
  await atomicWrite(join(root, Lifecycle.configFile), JSON.stringify(settings));
  return settings;
}
async function execute(
  command: readonly string[],
  timeout: number = Lifecycle.commandTimeoutMs,
): Promise<string> {
  const child = Bun.spawn([...command], {
    env: containerEnvironment(),
    stdout: Lifecycle.pipe,
    stderr: Lifecycle.ignored,
    timeout,
  });
  try {
    const bytes = await readResponseBytes(new Response(child.stdout), Lifecycle.maximumBytes);
    if ((await child.exited) !== 0) throw new Error(LifecycleMessages.engineFailed);
    return Buffer.from(bytes).toString().trim();
  } finally {
    if (child.exitCode === null) child.kill();
    await child.exited;
  }
}
export async function ensureDatabase(root: string, settings: SavedInstallation): Promise<void> {
  if (!settings.managedDatabase) return;
  const name = Lifecycle.containerPrefix + settings.installationId;
  const existing = await execute([
    settings.engine,
    ...LifecycleContainer.list,
    LifecycleContainer.nameFilter + name + LifecycleContainer.nameEnd,
    LifecycleContainer.format,
    LifecycleContainer.names,
  ]);
  if (existing === Text.empty) await createDatabase(root, settings, name);
  else {
    const labels = ContainerLabelsSchema.parse(
      JSON.parse(await execute([settings.engine, ...Lifecycle.inspect, name])),
    );
    if (labels[Lifecycle.label] !== settings.installationId)
      throw new Error(LifecycleMessages.foreign);
    await execute([settings.engine, LifecycleContainer.start, name]);
  }
  await waitForDatabase(settings, name);
}
async function createDatabase(
  root: string,
  settings: SavedInstallation,
  name: string,
): Promise<void> {
  await privateRoot(join(root, Lifecycle.folders[0]));
  await readFileBytes(join(root, Lifecycle.envFile), Lifecycle.maximumBytes);
  await execute([
    settings.engine,
    ...LifecycleContainer.run,
    LifecycleContainer.name,
    name,
    LifecycleContainer.label,
    Lifecycle.label + LifecycleContainer.equals + settings.installationId,
    LifecycleContainer.publish,
    LifecycleContainer.publishPrefix + settings.databasePort + LifecycleContainer.publishSuffix,
    LifecycleContainer.mount,
    LifecycleContainer.mountPrefix +
      join(root, Lifecycle.folders[0]) +
      LifecycleContainer.mountTarget,
    LifecycleContainer.envFile,
    join(root, Lifecycle.envFile),
    ...LifecycleContainer.user,
    ContainerSettings.postgres,
  ]);
}
async function waitForDatabase(settings: SavedInstallation, name: string): Promise<void> {
  const deadline = Date.now() + Lifecycle.readinessBudgetMs;
  for (let attempt = 0; attempt < Lifecycle.attempts && Date.now() < deadline; attempt++) {
    try {
      await execute(
        [settings.engine, ...Lifecycle.ready, name, ...Lifecycle.readiness],
        Lifecycle.readinessTimeoutMs,
      );
      return;
    } catch {}
    await Bun.sleep(Lifecycle.retryMs);
  }
  throw new Error(LifecycleMessages.databaseNotReady);
}
