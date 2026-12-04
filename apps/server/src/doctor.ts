import { queryBeforeDeadline } from "@titan/catalog";
import { aboutOrigin } from "@titan/config";
import { Lifecycle, LifecycleContainer, ServerSettings } from "@titan/constants";
import { LifecycleMessages } from "@titan/messages";
import { readResponseBytes } from "@titan/streams";
import { AboutResultSchema, DoctorSchema, type SavedInstallation } from "@titan/types";
import { savedInstallation } from "./bootstrap.ts";

export async function inspectServer(origin: string) {
  try {
    const response = await fetch(new URL(Lifecycle.aboutPath, aboutOrigin(origin)), {
      signal: AbortSignal.timeout(Lifecycle.timeoutMs),
    });
    if (response.status === ServerSettings.denied)
      return DoctorSchema.parse({
        status: Lifecycle.failed,
        message: LifecycleMessages.accessDenied,
      });
    const result = AboutResultSchema.parse(
      JSON.parse(Buffer.from(await readResponseBytes(response, Lifecycle.maximumBytes)).toString()),
    ).result;
    if (!response.ok) throw new Error(LifecycleMessages.serverStopped);
    return DoctorSchema.parse({
      status: result.status,
      message: LifecycleMessages.scope,
      about: result,
    });
  } catch {
    return DoctorSchema.parse({
      status: Lifecycle.failed,
      message: LifecycleMessages.serverStopped,
    });
  }
}
export async function doctor(path?: string) {
  try {
    const settings = await savedInstallation(path);
    const result = await inspectServer(LifecycleContainer.origin + settings.port);
    const database = await inspectDatabase(settings);
    return DoctorSchema.parse({
      ...result,
      database,
      status:
        result.status === Lifecycle.running && database.status === Lifecycle.running
          ? Lifecycle.running
          : Lifecycle.failed,
    });
  } catch (error) {
    return DoctorSchema.parse({
      status: Lifecycle.failed,
      message:
        error instanceof Error &&
        Object.values(LifecycleMessages).some((message) => message === error.message)
          ? error.message
          : LifecycleMessages.configFailed,
    });
  }
}

async function inspectDatabase(settings: SavedInstallation) {
  const database = new Bun.SQL(settings.databaseUrl, { max: 1, connectionTimeout: 1 });
  const query = database.unsafe(Lifecycle.ping);
  try {
    await queryBeforeDeadline(query);
    return { status: Lifecycle.running, message: LifecycleMessages.databaseConnected };
  } catch {
    return { status: Lifecycle.failed, message: LifecycleMessages.databaseFailed };
  } finally {
    await database.close({ timeout: 1 });
  }
}
