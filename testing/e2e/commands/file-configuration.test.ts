import { expect, test } from "bun:test";
import {
  configurationFileCase,
  fileServerJourney,
  invalidFileCommand,
  sourceFileCommand,
} from "../../factories/file-configuration.ts";
import { fixtureWorkspaceExists } from "../../factories/fixture-cleanup.ts";

test.each(["local", "container"])(
  "reads checked %s configuration through the config package",
  async (mode) => {
    const result = await configurationFileCase(mode);
    expect(result.host).toBe(mode === "container" ? "0.0.0.0" : "127.0.0.1");
    expect(result.connections).toBe(2);
  },
);

test.each(["local", "container"])("executes the %s file startup source path", async (mode) => {
  const result = await sourceFileCommand(mode);
  expect(result.code).toBe(0);
  expect(result.stdout).toContain("Titan is listening");
  expect(result.stderr).toBe("");
  expect(result.workspaceId).not.toBeNull();
  expect(await fixtureWorkspaceExists(String(result.workspaceId))).toBe(false);
});

test.each(["missing", "extra"])(
  "refuses unsafe file startup in its source path: %s",
  async (mode) => {
    const result = await sourceFileCommand(mode);
    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).not.toContain("postgres://");
  },
);

test.each(["missing", "extra"])("refuses invalid file startup arguments: %s", async (mode) => {
  expect(await invalidFileCommand(mode)).toEqual({ exit: 1, output: "", redacted: true });
});

test.each(["oversized", "invalid", "unsafe", "origin", "link", "directory"])(
  "refuses invalid configuration files: %s",
  async (mode) => {
    await expect(configurationFileCase(mode)).rejects.toBeInstanceOf(Error);
  },
);

test.each(["local", "container"])(
  "starts the server from %s file configuration and uses MCP",
  async (mode) => {
    const result = await fileServerJourney(mode);
    expect(result.result).toMatchObject({ status: "ready", version: "0.2.0-alpha.1" });
    expect(result.skills).toEqual([
      { id: "d58f6dc9-fb18-4112-8e55-8003ddf23fcb", title: "Work through Titan" },
    ]);
    expect(result.exit).toBe(0);
    expect(await fixtureWorkspaceExists(result.workspaceId)).toBe(false);
  },
);
