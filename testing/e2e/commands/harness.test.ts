import { afterAll, beforeAll, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { TitanModeSkill } from "@titan/messages";
import { stageGuide } from "../../factories/documentation.ts";
import {
  harnessCases,
  harnessInstallation,
  harnessSnapshot,
  rejectedHarness,
  remoteHarnessConfiguration,
} from "../../factories/harness.ts";
import { harnessSkills } from "../../factories/harness-skills.ts";
import { serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
beforeAll(async () => {
  fixture = await serverFixture(true);
});
afterAll(async () => {
  await fixture?.close();
});

test.each(harnessCases)(
  "installs scoped Titan mode for $client and preserves user opt-out",
  async ({ client, nativeCode }) => {
    const result = await harnessInstallation(client, fixture.server.url.origin);
    expect(result.installed.code).toBe(0);
    expect(result.preserved).toBe(true);
    expect(result.saved).toContain(`${fixture.server.url.origin}/mcp`);
    expect(result.skill).toBe(TitanModeSkill);
    expect(JSON.parse(result.startup.stdout).hookSpecificOutput.additionalContext).toContain(
      "user explicitly chose",
    );
    expect(JSON.parse(result.after.stdout).hookSpecificOutput.hookEventName).toBe("PostToolUse");
    expect(result.off.code).toBe(0);
    expect(JSON.parse(result.silent.stdout)).toEqual({});
    expect(result.retry.code).toBe(0);
    expect(result.retained.enabled).toBe(false);
    expect(JSON.parse(result.titan.stdout)).toEqual({});
    expect(JSON.parse(result.foreign.stdout)).toEqual({});
    expect(result.native.code).toBe(nativeCode);
    const skills = await harnessSkills(fixture.server.url, client);
    expect(skills.listed).toBe(1);
    expect(skills.sameRecord).toBe(true);
    expect(skills.nativeGuidance).toBe(true);
    expect(skills.completeDiscovery).toBe(true);
    expect(skills.operations).toContain("capabilities_list");
    expect(skills.operations).toContain("skills_list");
    expect(skills.operations).toContain("skills_read");
    expect(skills).toMatchSnapshot(`${client} skills protocol`);
    expect(
      harnessSnapshot({
        level: "scripted hook events; no native model session",
        files: result.files,
        skill: result.skill,
        startup: JSON.parse(result.startup.stdout),
        after: JSON.parse(result.after.stdout),
        disabled: JSON.parse(result.silent.stdout),
        titan: JSON.parse(result.titan.stdout),
        foreign: JSON.parse(result.foreign.stdout),
        preserved: result.preserved,
        retainedOptOut: !result.retained.enabled,
        nativeConfigurationExit: result.native.code,
        plugin: result.plugin,
      }),
    ).toMatchSnapshot(client);
  },
  60000,
);

test.each(["malformed", "conflict", "symlink", "origin"])(
  "keeps existing setup when installation fails: %s",
  async (mode) => {
    const result = await rejectedHarness(mode);
    expect(result.result.code).toBe(1);
    expect(result.saved).toBe(result.original);
    expect(result.result.stderr).not.toContain("password");
  },
);
test("checks the generated OpenCode hook and writes the installation guide", async () => {
  const result = await harnessInstallation("opencode", fixture.server.url.origin);
  expect(result.installed.code).toBe(0);
  expect(
    await readFile(new URL("../../../.agents/skills/titan/SKILL.md", import.meta.url), "utf8"),
  ).toBe(TitanModeSkill);
  expect(result.native.code).toBe(0);
  expect(result.native.stdout).toContain("titan");
  expect(result.plugin?.system).toHaveLength(1);
  expect(result.plugin?.output).toContain("Titan mode is enabled");
  expect(result.plugin?.disabled).toBe("original result");
  expect(result.plugin?.foreign).toBe(0);
  await stageGuide("harness-titan-mode", [
    "The installer wrote scoped MCP settings and the Titan connection skill in temporary folders.",
    "Startup and post-tool reminders stopped after mode was disabled and stayed disabled after installation was repeated.",
    "OpenCode read the generated configuration. Its generated hook preserved tool output and respected project scope and mode changes.",
    "T3 Code configuration follows its documented shared settings format. A running T3 Code session was not tested.",
    "Native hook trust and live model choices remain untested. The full Titan development loop is unfinished.",
    "Per-harness snapshots retain scrubbed settings, the connection skill, scripted hook events, opt-out, project boundaries, and OpenCode plugin output. They use no paid model calls.",
    "Snapshots replay expected event contracts. They do not prove that each native harness emits those events or runs hooks in a live session.",
  ]);
}, 60000);

test.each(["https://titan.example.com", "https://team.example.org"])(
  "keeps native OpenCode authentication available for %s",
  async (origin) => {
    const result = await remoteHarnessConfiguration(origin);
    expect(result.result.code).toBe(0);
    const url = new URL(result.server.url);
    expect(url.origin + url.pathname).toBe(`${origin}/mcp`);
    expect(url.searchParams.get("titan_context")).toMatch(/^[a-f0-9-]{36}$/);
    expect(result.server.oauth).toBeUndefined();
  },
);
