import { spyOn } from "bun:test";
import { chmod, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Telemetry } from "@titan/telemetry";
import { SavedInstallationSchema } from "@titan/types";
import { FixtureDatabase } from "./catalog.ts";
import { removeFixtureWorkspace } from "./fixture-cleanup.ts";
import { restoreEnvironment } from "./local-configuration.ts";
import { freePort } from "./ports.ts";
import { serverFixture } from "./server.ts";

let loaded = false;

export async function parentCommand(args: string[], environment: NodeJS.ProcessEnv = {}) {
  const previous = Object.fromEntries(Object.keys(environment).map((key) => [key, Bun.env[key]]));
  const argv = [...Bun.argv];
  const code = process.exitCode;
  const info = console.info;
  const error = console.error;
  const output: string[] = [];
  const errors: string[] = [];
  const result = { code: 0, stdout: "", stderr: "" };
  const interrupt = process.listeners("SIGINT");
  const terminate = process.listeners("SIGTERM");
  try {
    restoreEnvironment(environment);
    Bun.argv.splice(
      0,
      Bun.argv.length,
      process.execPath,
      args[0] ?? "apps/server/src/main.ts",
      ...args.slice(1),
    );
    process.exitCode = 0;
    console.info = (...values: unknown[]) => {
      if (output.length >= 100) throw new Error("Output limit");
      output.push(
        values
          .map((value) => (typeof value === "string" ? value : JSON.stringify(value)))
          .join(" "),
      );
    };
    console.error = (...values: unknown[]) => {
      if (errors.length >= 100) throw new Error("Output limit");
      errors.push(values.join(" "));
    };
    const initial = !loaded;
    loaded = true;
    const entry = await import("@titan/server-app");
    if (!initial) await entry.runServerEntry();
    return result;
  } finally {
    for (const listener of process
      .listeners("SIGTERM")
      .filter((listener) => !terminate.includes(listener))) {
      await Reflect.apply(listener, process, []);
      process.removeListener("SIGTERM", listener);
    }
    for (const listener of process
      .listeners("SIGINT")
      .filter((listener) => !interrupt.includes(listener)))
      process.removeListener("SIGINT", listener);
    result.code = Number(process.exitCode ?? 0);
    result.stdout = output.join("\n");
    result.stderr = errors.join("\n");
    console.info = info;
    console.error = error;
    Bun.argv.splice(0, Bun.argv.length, ...argv);
    process.exitCode = code ?? 0;
    restoreEnvironment(previous);
  }
}

export async function parentLifecycle(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-parent-command-"));
  const state = join(root, "state");
  const environment = {
    TITAN_DATABASE_URL: FixtureDatabase.url,
    TITAN_WORKSPACE_ID: crypto.randomUUID(),
    TITAN_OWNER_ID: crypto.randomUUID(),
    TITAN_WORKSPACE_NAME: "Parent test workspace",
    TITAN_PORT: String(freePort()),
  };
  let workspaceId: string | undefined =
    mode === "serve" ? environment.TITAN_WORKSPACE_ID : undefined;
  try {
    if (mode === "bootstrap" || mode === "doctor" || mode === "start") {
      const setup = await bootstrapParent(state, environment);
      workspaceId = setup.workspaceId;
      return mode === "bootstrap"
        ? setup.result
        : await parentCommand(["entry", mode, state], environment);
    }
    if (mode === "mcp")
      return await parentCommand(
        ["entry", "client-config", "codex", "http://127.0.0.1:7734"],
        environment,
      );
    return await parentCommand(["entry", mode], environment);
  } finally {
    if (workspaceId) await removeFixtureWorkspace(workspaceId);
    await rm(root, { recursive: true, force: true });
  }
}

export async function diagnosticCommand(mode: string) {
  const fixture = await serverFixture();
  const root = await mkdtemp(join(tmpdir(), "titan-doctor-source-"));
  const state = join(root, "state");
  let workspaceId: string | undefined;
  try {
    if (mode === "comma" || mode === "newline")
      return await parentCommand([
        "entry",
        "bootstrap",
        join(root, mode === "comma" ? "unsafe,state" : "unsafe\nstate"),
      ]);
    if (mode === "denied")
      await fixture.database.unsafe(FixtureDatabase.revoke, [
        fixture.identity.workspaceId,
        fixture.identity.identityId,
      ]);
    if (mode === "ready" || mode === "denied")
      return await parentCommand(["entry", "about", fixture.server.url.origin]);
    const setup = await parentCommand(["entry", "bootstrap", state], {
      TITAN_DATABASE_URL: FixtureDatabase.url,
      TITAN_PORT: String(fixture.server.port),
    });
    if (setup.code) throw new Error("Setup failed.");
    workspaceId = SavedInstallationSchema.parse(
      await Bun.file(join(state, "settings.json")).json(),
    ).workspaceId;
    if (mode === "public-root") await chmod(state, 0o755);
    if (mode === "public-file") await chmod(join(state, "settings.json"), 0o644);
    if (mode === "locked") {
      await writeFile(join(state, ".setup-lock"), "", { mode: 0o600 });
      return await parentCommand(["entry", "bootstrap", state]);
    }
    if (mode === "invalid-state")
      await writeFile(join(state, "settings.json"), "{", { mode: 0o600 });
    if (mode === "database") {
      const file = join(state, "settings.json");
      const settings = await Bun.file(file).json();
      settings.databaseUrl = `postgres://titan_test@127.0.0.1:${freePort()}/missing`;
      await writeFile(file, JSON.stringify(settings), { mode: 0o600 });
    }
    if (mode === "occupied") return await parentCommand(["entry", "start", state]);
    if (mode === "not-directory") {
      await writeFile(join(root, "file"), "private");
      return await parentCommand(["entry", "start", join(root, "file/child")]);
    }
    return await parentCommand(["entry", "doctor", state]);
  } finally {
    await fixture.close();
    if (workspaceId) await removeFixtureWorkspace(workspaceId);
    await rm(root, { recursive: true, force: true });
  }
}

export async function startupFailure(mode: string) {
  const fixture = await serverFixture();
  const workspaceId = crypto.randomUUID();
  const shutdown = Telemetry.prototype.shutdown;
  const failure = spyOn(Telemetry.prototype, "shutdown").mockImplementation(async function (
    this: Telemetry,
  ) {
    await shutdown.call(this);
    throw new Error("Synthetic shutdown failure");
  });
  try {
    return await parentCommand(["entry", "serve"], {
      TITAN_DATABASE_URL:
        mode === "database"
          ? `postgres://titan_test@127.0.0.1:${freePort()}/missing`
          : FixtureDatabase.url,
      TITAN_WORKSPACE_ID: workspaceId,
      TITAN_OWNER_ID: crypto.randomUUID(),
      TITAN_WORKSPACE_NAME: "Startup failure fixture",
      TITAN_PORT: mode === "occupied" ? String(fixture.server.port) : String(freePort()),
    });
  } finally {
    failure.mockRestore();
    await fixture.close();
    await removeFixtureWorkspace(workspaceId);
  }
}

async function bootstrapParent(state: string, environment: NodeJS.ProcessEnv) {
  const result = await parentCommand(["entry", "bootstrap", state], environment);
  if (result.code !== 0) throw new Error("Fixture bootstrap failed.");
  const settings = SavedInstallationSchema.parse(
    await Bun.file(join(state, "settings.json")).json(),
  );
  return { result, workspaceId: settings.workspaceId };
}
