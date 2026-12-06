import { afterAll, beforeAll, expect, test } from "bun:test";
import { buildFixture } from "../../factories/build.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { installedLifecycle, refusedSetup } from "../../factories/lifecycle.ts";
import { mockedBootstrap } from "../../factories/lifecycle-container.ts";
import { migrationProcess } from "../../factories/migration-process.ts";
import {
  preparedPreviewArchive,
  removePreviewArchive,
} from "../../factories/portable-documentation.ts";

let archive: string;
let root: string | undefined;
beforeAll(async () => {
  await buildFixture();
  const prepared = await preparedPreviewArchive();
  root = prepared.root;
  archive = prepared.archive;
});
afterAll(async () => {
  await removePreviewArchive(root);
});
test.each(["user", "project"])(
  "bootstraps and starts the installed plugin with %s state",
  async (scope) => {
    const result = await installedLifecycle(archive, scope);
    expect(result.setup.code).toBe(0);
    expect(result.repeated.code).toBe(0);
    expect(result.sameSettings).toBe(true);
    expect(result.mode).toBe(0o600);
    expect(result.about.status).toBe("ready");
    expect(result.called.isError).not.toBe(true);
    expect(result.sdk).toEqual(result.about);
    expect(result.report.status).toBe("ready");
    expect(result.migrations.map((change) => change.version)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
    ]);
    expect(result.plugin).toContain("background process controls");
    expect(result.native.map((entry) => entry.client)).toEqual(["codex", "claude", "antigravity"]);
    expect(result.native.map((entry) => entry.tools)).toEqual([["about"], ["about"], ["about"]]);
    expect(result.native.map((entry) => entry.receivedEvidence)).toEqual([true, true, true]);
    expect(result.screens.map((screen) => screen.errors)).toEqual([[], []]);
    expect(result.screens.map((screen) => screen.overflow)).toEqual([false, false]);
    expect(result.screens.map((screen) => screen.url)).toEqual([
      result.about.dashboardUrl,
      result.about.dashboardUrl,
    ]);
    expect(result.stopped.code).toBe(1);
    expect(result.stopped.report.status).toBe("needs-attention");
    expect(result.stopped.report.database?.status).toBe("ready");
    const interrupted = await migrationProcess(scope === "user" ? "SIGTERM" : "SIGKILL");
    expect(interrupted.code).not.toBe(0);
    expect(interrupted.tables).toEqual(["titan_catalog"]);
    expect(interrupted.migrations.map((change) => change.version)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
    ]);
    await stageGuide("about-and-startup", [
      "The installed bundle prepared private user and project settings, preserved them on retry, started the same server, and stopped cleanly.",
      "HTTP, MCP, SDK, and installed Codex, Claude Code, and Antigravity clients read the about tool using local model fixtures.",
      "Doctor checked the running server and then reported its stopped state while PostgreSQL stayed reachable.",
      `The installed start found ${result.migrations.length} saved database change versions with checksums.`,
      `Separate migration processes stopped under SIGTERM and SIGKILL. PostgreSQL removed their partial changes and saved history. Retrying applied ${interrupted.migrations.length} versions.`,
      "This journey used the existing test PostgreSQL database. Managed-container startup and other host systems have separate checks.",
    ]);
  },
  60000,
);
test.each(["symlink", "public"])(
  "rejects unsafe setup without printing a database URL: %s",
  async (mode) => {
    const result = await refusedSetup(mode);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("private state folder");
    expect(result.stdout + result.stderr).not.toContain("postgres://");
  },
);

test.each(["docker", "podman"])(
  "prepares one database through the %s command contract",
  async (engine) => {
    const result = await mockedBootstrap(engine, "ready");
    expect(result.result.code).toBe(0);
    expect(result.calls.map((args) => args[0])).toEqual(["container", "run", "exec"]);
    const run = result.calls[1];
    expect(run).toContain("127.0.0.1:65432:5432");
    expect(run).toContain(
      `type=bind,source=${result.state}/postgres,target=/var/lib/postgresql/data`,
    );
    expect(run).toContain("--env-file");
    expect(result.log).not.toContain("POSTGRES_PASSWORD=");
    expect(result.settingsExist).toBe(true);
  },
);
test.each(["foreign", "failure", "mount-link", "env-link"])(
  "refuses an unsafe database engine result: %s",
  async (mode) => {
    const result = await mockedBootstrap("podman", mode);
    expect(result.result.code).toBe(1);
    expect(result.calls.map((args) => args[0])).not.toContain("run");
    expect(result.calls.map((args) => args[0])).not.toContain("start");
    expect(result.settingsExist).toBe(true);
    expect(result.result.stderr).not.toContain("postgres://");
  },
);
