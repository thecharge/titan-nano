import { expect, test } from "bun:test";
import { sourceHarness, sourceHarnessRefusal } from "../../factories/harness-source.ts";

test.each(["codex", "claude", "antigravity", "opencode", "t3code"])(
  "measures harness setup and opt-out through the real source: %s",
  async (client) => {
    const result = await sourceHarness(client);
    expect(result.installed.code).toBe(0);
    expect(result.repeated.code).toBe(0);
    expect(JSON.parse(result.reminder.stdout).hookSpecificOutput.additionalContext).toContain(
      "user explicitly chose",
    );
    expect(JSON.parse(result.emptyInput.stdout).hookSpecificOutput.additionalContext).toContain(
      "user explicitly chose",
    );
    expect(JSON.parse(result.silent.stdout)).toEqual({});
    expect(JSON.parse(result.mode.stdout).enabled).toBe(false);
    expect(result.skill).toContain("capabilities_list");
  },
);

test.each([
  "not-directory",
  "malformed",
  "unsafe-file",
  "profile-file",
  "profile-link",
  "json-conflict",
  "toml-conflict",
  "entry-newline",
  "entry-quote",
])("refuses unsafe source harness setup: %s", async (mode) => {
  const result = await sourceHarnessRefusal(mode);
  expect(result.code).toBe(1);
  expect(result.stdout + result.stderr).not.toContain("private fixture");
});
