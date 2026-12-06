import { expect, test } from "bun:test";
import { mockedBootstrap } from "../../factories/lifecycle-container.ts";
import {
  diagnosticCommand,
  parentCommand,
  parentLifecycle,
  startupFailure,
} from "../../factories/local-command.ts";

test.each(["bootstrap", "start", "serve", "check-config", "mcp"])(
  "runs the source command without a child coverage gap: %s",
  async (mode) => {
    const result = await parentLifecycle(mode);
    expect(result.code).toBe(0);
    expect(result.stderr).toBe("");
  },
);
test.each(["doctor", "wrong-command", "client-config", "client-mode"])(
  "reports a failed source command without a database URL: %s",
  async (mode) => {
    const result = await parentLifecycle(mode);
    expect(result.code).toBe(1);
    expect(result.stdout + result.stderr).not.toContain("postgres://");
  },
);

test.each(["docker", "podman"])(
  "measures managed database startup using the %s fixture",
  async (engine) => {
    const result = await mockedBootstrap(engine, "ready", parentCommand);
    expect(result.result.code).toBe(0);
    expect(result.calls.map((args) => args[0])).toEqual(["container", "run", "exec"]);
  },
);
test.each(["foreign", "failure", "mount-link", "env-link"])(
  "measures refused database setup: %s",
  async (mode) => {
    const result = await mockedBootstrap("podman", mode, parentCommand);
    expect(result.result.code).toBe(1);
    expect(result.calls.map((args) => args[0])).not.toContain("run");
  },
);

test.each(["docker", "podman"])(
  "starts an existing owned database using the %s fixture",
  async (engine) => {
    const result = await mockedBootstrap(engine, "owned", parentCommand);
    expect(result.result.code).toBe(0);
    expect(result.calls.map((args) => args[0])).toEqual(["container", "inspect", "start", "exec"]);
  },
);

test.each(["ready", "doctor-ready"])("reports a running server through %s", async (mode) => {
  const result = await diagnosticCommand(mode);
  expect(result.code).toBe(0);
  expect(JSON.parse(result.stdout).status).toBe("ready");
});
test.each([
  "denied",
  "invalid-state",
  "database",
  "locked",
  "occupied",
  "not-directory",
  "comma",
  "newline",
  "public-root",
  "public-file",
])("refuses an unsafe or failed local command: %s", async (mode) => {
  const result = await diagnosticCommand(mode);
  expect(result.code).toBe(1);
  expect(result.stderr + result.stdout).not.toContain("postgres://");
});

test("refuses a database that never becomes ready", async () => {
  const result = await mockedBootstrap("podman", "not-ready", parentCommand);
  expect(result.result.code).toBe(1);
  expect(result.calls.filter((args) => args[0] === "exec").length).toBeGreaterThan(1);
  expect(result.settingsExist).toBe(true);
  expect(result.result.stderr).toContain("ready");
}, 35000);

test.each(["occupied", "shutdown", "database"])(
  "reports a source server failure: %s",
  async (mode) => {
    const result = await startupFailure(mode);
    expect(result.stderr).toMatch(/failed|could not/i);
  },
);
