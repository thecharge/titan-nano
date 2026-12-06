import type { Identity } from "@titan/types";
import { FixtureDatabase } from "./catalog.ts";
import { workspaceRoot } from "./commands.ts";
import { readServerReady } from "./process-readiness.ts";

export async function nativeDashboardProcess(identity: Identity, documentationRoot?: string) {
  const listener = Bun.listen({ hostname: "127.0.0.1", port: 0, socket: { data() {} } });
  const port = listener.port;
  listener.stop(true);
  const child = Bun.spawn([process.execPath, "apps/server/src/main.ts", "serve"], {
    cwd: workspaceRoot,
    env: {
      ...Bun.env,
      TITAN_DATABASE_URL: FixtureDatabase.url,
      TITAN_WORKSPACE_ID: identity.workspaceId,
      TITAN_OWNER_ID: identity.identityId,
      TITAN_WORKSPACE_NAME: "Dashboard browser fixture",
      TITAN_PORT: String(port),
      TITAN_DOCUMENTATION_ROOT: documentationRoot ?? Bun.env.TITAN_DOCUMENTATION_ROOT,
    },
    stdout: "pipe",
    stderr: "inherit",
  });
  try {
    await readServerReady(child.stdout);
    return {
      url: new URL(`http://127.0.0.1:${port}`),
      async stop() {
        child.kill("SIGTERM");
        await child.exited;
      },
    };
  } catch (error) {
    child.kill("SIGTERM");
    await child.exited;
    throw error;
  }
}
