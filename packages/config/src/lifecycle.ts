import { homedir } from "node:os";
import { resolve } from "node:path";
import { ContainerSettings, Lifecycle, LifecycleContainer, ServerSettings } from "@titan/constants";
import { BootstrapEnvironmentSchema, SdkConfigurationSchema } from "@titan/types";
export function installationRoot(path?: string): string {
  return resolve(
    path ?? Bun.env.TITAN_STATE_DIRECTORY ?? resolve(homedir(), Lifecycle.defaultHome),
  );
}
export function bootstrapEnvironment() {
  return BootstrapEnvironmentSchema.parse({
    databaseUrl: Bun.env.TITAN_DATABASE_URL,
    port: Bun.env.TITAN_PORT ?? ServerSettings.defaultPort,
    databasePort: Bun.env.TITAN_DATABASE_PORT ?? Lifecycle.databasePort,
    engine: Bun.env.TITAN_CONTAINER_ENGINE ?? ContainerSettings.defaultEngine,
  });
}
export function aboutOrigin(value?: string): string {
  return SdkConfigurationSchema.shape.origin.parse(
    value ??
      Bun.env.TITAN_SERVER_ORIGIN ??
      new URL(
        Lifecycle.aboutPath,
        LifecycleContainer.origin + (Bun.env.TITAN_PORT ?? ServerSettings.defaultPort),
      ).origin,
  );
}
