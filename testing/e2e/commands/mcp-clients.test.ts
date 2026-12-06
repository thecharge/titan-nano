import { expect, test } from "bun:test";
import {
  clientSetupCases,
  clientSetupCommand,
  installedClientRegistration,
  invalidClientSetupCases,
} from "../../factories/mcp-clients.ts";

test.each(clientSetupCases)("prints $client setup without a database", async (input) => {
  const result = await clientSetupCommand(input.client, input.origin);
  expect(result.code).toBe(0);
  expect(JSON.parse(result.text).url).toBe(new URL("/mcp", input.origin).href);
});

test.each(invalidClientSetupCases)("refuses unsafe client setup $client $origin", async (input) => {
  const result = await clientSetupCommand(input.client, input.origin);
  expect(result.code).toBe(1);
  expect(result.text).not.toContain("password");
});

test.each(clientSetupCases)(
  "registers Titan with installed $client in an isolated profile",
  async (input) => {
    const result = await installedClientRegistration(input.client);
    expect(result.version.code).toBe(0);
    expect(result.registered.code).toBe(0);
    expect(result.existing.code).toBe(0);
    expect(result.preserved.code).toBe(0);
    expect(result.preserved.stdout).toContain("fixture-existing");
    expect(result.inspected.code).toBe(0);
    expect(result.inspected.stdout).toContain(result.url);
  },
  60000,
);

test.each(["http://127.0.0.1:7733", "http://localhost:7733"])(
  "prints pinned OpenCode setup: %s",
  async (origin) => {
    const result = await clientSetupCommand("opencode", origin);
    expect(result.code).toBe(0);
    const setup = JSON.parse(result.text);
    expect(setup.configuration.mcp.titan.url).toBe(`${origin}/mcp`);
    expect(setup.configuration.mcp.titan.oauth).toBe(false);
    expect(setup.registration).toContain("client-install");
  },
);

test.each(["http://127.0.0.1:7733", "http://localhost:7733"])(
  "prints pinned T3 Code setup: %s",
  async (origin) => {
    const result = await clientSetupCommand("t3code", origin);
    expect(result.code).toBe(0);
    const setup = JSON.parse(result.text);
    expect(setup.configuration.mcpServers.titan.url).toBe(`${origin}/mcp`);
    expect(setup.registration).toContain("t3code");
  },
);
