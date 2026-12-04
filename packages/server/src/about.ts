import { type Catalog, CatalogError } from "@titan/catalog";
import { Lifecycle, ServerSettings } from "@titan/constants";
import { LifecycleMessages } from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import { AboutSchema, type Identity } from "@titan/types";

export async function serverAbout(
  catalog: Catalog,
  identity: Identity,
  origin: string,
  telemetry: Telemetry,
) {
  const database = await databaseCheck(catalog, identity);
  const failures = telemetry.health().exportFailures;
  return AboutSchema.parse({
    name: ServerSettings.name,
    version: ServerSettings.version,
    dashboardUrl: new URL(Lifecycle.dashboardPath, origin).href,
    mcpUrl: new URL(ServerSettings.mcpPath, origin).href,
    status:
      database.status === Lifecycle.running && failures === 0
        ? Lifecycle.running
        : Lifecycle.failed,
    checks: {
      database,
      activity: {
        status: failures === 0 ? Lifecycle.running : Lifecycle.failed,
        message:
          failures === 0 ? LifecycleMessages.activityReady : LifecycleMessages.activityFailed,
      },
    },
    limits: LifecycleMessages.scope,
  });
}
async function databaseCheck(catalog: Catalog, identity: Identity) {
  try {
    await catalog.checkAccess(identity);
    return { status: Lifecycle.running, message: LifecycleMessages.databaseReady };
  } catch (error) {
    if (error instanceof CatalogError) throw error;
    return { status: Lifecycle.failed, message: LifecycleMessages.databaseFailed };
  }
}
