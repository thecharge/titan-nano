import { expect } from "bun:test";
import { chmod, lstat, mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TitanClient, TitanClientError } from "@titan/sdk";
import { operations, serveLocal } from "@titan/server";
import { readResponseBytes } from "@titan/streams";
import { Telemetry } from "@titan/telemetry";
import {
  AboutResultSchema,
  DoctorSchema,
  type Identity,
  SavedInstallationSchema,
} from "@titan/types";
import { SQL } from "bun";
import { installServerPreview } from "../../tooling/scripts/bootstrap-install.ts";
import { accountIssuer } from "./auth.ts";
import { aboutBrowser } from "./browser-process.ts";
import { FixtureDatabase } from "./catalog.ts";
import { nativeClientToolJourney } from "./client-model.ts";
import {
  closeFixtureResources,
  removeFixtureWorkspace,
  stopFixtureProcess,
} from "./fixture-cleanup.ts";
import { installedMigrationHistory } from "./migrations.ts";
import { workspaceRoot } from "./paths.ts";
import { newPerson } from "./people-input.ts";
import { freePort } from "./ports.ts";
import { readServerReady } from "./process-readiness.ts";
import { changedGrants, mcpClient, serverFixture } from "./server.ts";

export async function captureLifecycle(args: string[], env: NodeJS.ProcessEnv = {}) {
  const child = Bun.spawn([process.execPath, ...args], {
    cwd: workspaceRoot,
    env: { ...Bun.env, ...env },
    stdout: "pipe",
    stderr: "pipe",
    timeout: 15000,
  });
  const output = readResponseBytes(new Response(child.stdout), 65536);
  const errors = readResponseBytes(new Response(child.stderr), 65536);
  try {
    const code = await child.exited;
    return {
      code,
      stdout: new TextDecoder().decode(await output),
      stderr: new TextDecoder().decode(await errors),
    };
  } finally {
    if (child.exitCode === null) child.kill();
    await child.exited;
  }
}
export async function installedLifecycle(archive: string, scope: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-life-"));
  const installation = join(root, "installed plugin");
  const state = join(root, `${scope} state`);
  await installServerPreview(archive, installation, workspaceRoot);
  const entry = join(installation, "main.ts");
  const environment = { TITAN_DATABASE_URL: FixtureDatabase.url, TITAN_PORT: String(freePort()) };
  let child: ReturnType<typeof Bun.spawn> | undefined;
  let client: Awaited<ReturnType<typeof mcpClient>> | undefined;
  let workspaceId: string | undefined;
  try {
    const setup = await captureLifecycle([entry, "bootstrap", state], environment);
    const settingsBytes = await readFile(join(state, "settings.json"));
    const settings = SavedInstallationSchema.parse(JSON.parse(settingsBytes.toString()));
    workspaceId = settings.workspaceId;
    const repeated = await captureLifecycle([entry, "bootstrap", state], {
      ...environment,
      TITAN_PORT: String(freePort()),
    });
    const sameSettings = settingsBytes.equals(await readFile(join(state, "settings.json")));
    const mode = (await lstat(join(state, "settings.json"))).mode & 0o777;
    child = Bun.spawn([process.execPath, entry, "start", state], {
      cwd: root,
      env: { PATH: Bun.env.PATH },
      stdout: "pipe",
      stderr: "inherit",
      timeout: 45000,
    });
    if (!(child.stdout instanceof ReadableStream)) throw new Error("Missing server output.");
    await readServerReady(child.stdout);
    const base = new URL(`http://127.0.0.1:${settings.port}`);
    const about = AboutResultSchema.parse(
      await (await fetch(new URL("/about", base))).json(),
    ).result;
    client = await mcpClient(base);
    const called = await client.callTool({ name: "about", arguments: {} });
    const sdk = await new TitanClient({ origin: base.origin }).call("about", {});
    const migrations = await installedMigrationHistory();
    const checked = await captureLifecycle([entry, "doctor", state]);
    const report = DoctorSchema.parse(JSON.parse(checked.stdout));
    const native = [];
    for (const name of ["codex", "claude", "antigravity"] as const)
      native.push(await nativeClientToolJourney(name, base, about.dashboardUrl, "about"));
    const screens = [];
    for (const narrow of [false, true]) screens.push(await aboutBrowser(base, narrow, true));
    await client.close();
    client = undefined;
    child.kill("SIGTERM");
    await child.exited;
    child = undefined;
    const stopped = await captureLifecycle([entry, "doctor", state]);
    return {
      setup,
      repeated,
      sameSettings,
      mode,
      about,
      called,
      sdk: sdk.result,
      report,
      native,
      screens,
      migrations,
      stopped: { code: stopped.code, report: DoctorSchema.parse(JSON.parse(stopped.stdout)) },
      plugin: await readFile(join(installation, "commands/start.md"), "utf8"),
    };
  } finally {
    await closeFixtureResources([
      async () => client?.close(),
      () => stopFixtureProcess(child),
      async () => {
        if (workspaceId) await removeFixtureWorkspace(workspaceId);
      },
      () => rm(root, { recursive: true, force: true }),
    ]);
  }
}
export async function refusedSetup(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-setup-no-"));
  const state = join(root, "state");
  try {
    if (mode === "symlink") await symlink(root, state);
    if (mode === "public") {
      await Bun.write(join(root, "marker"), "Keep this file.");
      await chmod(root, 0o755);
    }
    const target = mode === "public" ? root : state;
    return await captureLifecycle(["apps/server/src/main.ts", "bootstrap", target], {
      TITAN_DATABASE_URL: FixtureDatabase.url,
      TITAN_CONTAINER_ENGINE: "not-an-engine",
    });
  } finally {
    await chmod(root, 0o700);
    await rm(root, { recursive: true, force: true });
  }
}
export async function databaseFailureAbout(mode: string) {
  const fixture = await serverFixture();
  try {
    const headers: Record<string, string> = {};
    if (mode === "jwt") {
      const issuer = await accountIssuer();
      await fixture.catalog.people.update(fixture.identity, {
        ...newPerson("owner", fixture.identity.identityId),
        bindings: [{ issuer: issuer.policy.issuer, subject: "owner-account" }],
      });
      const token = await issuer.sign();
      await new TitanClient({ origin: fixture.server.url.origin }).call("access.update", {
        expectedRevision: 0,
        requestKey: crypto.randomUUID(),
        policy: issuer.policy,
        proofToken: token,
      });
      headers.authorization = `Bearer ${token}`;
    }
    await fixture.telemetry.shutdown();
    await fixture.database.close();
    const response = await fetch(new URL("/about", fixture.server.url), { headers });
    const operation = operations(
      fixture.catalog,
      () => fixture.server.url.origin,
      fixture.telemetry,
    ).find((entry) => entry.name === "about");
    if (!operation) throw new Error("Missing health operation");
    const diagnostic = AboutResultSchema.parse({
      result: await operation.execute(fixture.identity, {}),
    }).result;
    return { diagnostic, status: response.status, body: await response.json() };
  } finally {
    await fixture.close();
  }
}

export async function activityFailureAbout(failWork: boolean) {
  const fixture = await serverFixture();
  const closed = new SQL(FixtureDatabase.url, { max: 1 });
  await closed.close();
  const telemetry = new Telemetry(closed);
  const server = serveLocal(fixture.catalog, fixture.identity, telemetry);
  const shutdownErrors: unknown[] = [];
  try {
    const exportFailed = await failTelemetryExport(telemetry, fixture.identity, failWork);
    return {
      exportFailed,
      shutdownErrors,
      failures: telemetry.health().exportFailures,
      about: AboutResultSchema.parse(await (await fetch(new URL("/about", server.url))).json())
        .result,
    };
  } finally {
    await server.stop(true);
    await telemetry.shutdown().catch((error: unknown) => {
      shutdownErrors.push(error);
    });
    await fixture.close();
  }
}

export async function revokedAbout(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  client: Awaited<ReturnType<typeof mcpClient>>,
  mode: string,
): Promise<boolean> {
  return changedGrants(fixture, "revoked", async () => {
    if (mode === "mcp") {
      await expect(client.callTool({ name: "about", arguments: {} })).rejects.toMatchObject({
        code: 403,
      });
      return true;
    }
    try {
      await new TitanClient({ origin: fixture.server.url.origin }).call("about", {});
      return false;
    } catch (error) {
      return (
        error instanceof TitanClientError && error.code === "ACCESS_DENIED" && error.status === 403
      );
    }
  });
}

async function failTelemetryExport(
  telemetry: Telemetry,
  identity: Identity,
  failWork: boolean,
): Promise<boolean> {
  try {
    await telemetry.run(identity, "fixture-export", async () => {
      if (failWork) throw new Error("Synthetic work failure.");
    });
  } catch (error) {
    if (!failWork) throw error;
  }
  let exportFailed = false;
  try {
    await telemetry.flush();
  } catch {
    exportFailed = true;
  }
  return exportFailed;
}
