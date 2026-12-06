import { join } from "node:path";
import {
  aboutOrigin,
  bootstrapEnvironment,
  configuration,
  containerEngine,
  containerEnvironment,
  documentationPaths,
  installationRoot,
} from "@titan/config";

export function restoreEnvironment(values: NodeJS.ProcessEnv): void {
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete Bun.env[key];
    else Bun.env[key] = value;
  }
}

export function localConfigurationCase(mode: string) {
  const values = {
    TITAN_DATABASE_URL: "postgres://fixture@127.0.0.1:65439/fixture",
    TITAN_WORKSPACE_ID: crypto.randomUUID(),
    TITAN_OWNER_ID: crypto.randomUUID(),
    TITAN_WORKSPACE_NAME: "Private fixture",
    TITAN_HOST: "127.0.0.1",
    TITAN_PORT: "7734",
    TITAN_DATABASE_PORT: "65432",
    TITAN_DATABASE_CONNECTIONS: "2",
    TITAN_CONTAINER_ENGINE: "podman",
    TITAN_DOCUMENTATION_ROOT: undefined,
    TITAN_STATE_DIRECTORY: undefined,
    TITAN_SERVER_ORIGIN: undefined,
  };
  const previous = Object.fromEntries(Object.keys(values).map((key) => [key, Bun.env[key]]));
  try {
    restoreEnvironment(values);
    if (mode === "docker") Bun.env.TITAN_CONTAINER_ENGINE = "docker";
    if (mode === "remote") Bun.env.TITAN_HOST = "0.0.0.0";
    if (mode === "sqlite") Bun.env.TITAN_DATABASE_URL = "file:///private/fixture.db";
    if (mode === "paths") {
      Bun.env.TITAN_DOCUMENTATION_ROOT = join(process.cwd(), ".titan-delivery/documentation-stage");
      Bun.env.TITAN_STATE_DIRECTORY = join(process.cwd(), ".titan-delivery/fixture-not-created");
      Bun.env.TITAN_SERVER_ORIGIN = "http://127.0.0.1:7735";
    }
    return {
      configuration: configuration(),
      bootstrap: bootstrapEnvironment(),
      engine: containerEngine(),
      builder: containerEnvironment().DOCKER_BUILDKIT,
      documents: documentationPaths(),
      root: installationRoot(),
      origin: aboutOrigin(),
    };
  } finally {
    restoreEnvironment(previous);
  }
}
