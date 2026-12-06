import { expect, test } from "bun:test";
import { clientVerificationEnvironment, mcpClientSetup } from "@titan/config";
import { McpClientSetupSchema } from "@titan/types";
import { clientSetupCases, invalidClientSetupCases } from "../../factories/mcp-clients.ts";

test.each(clientSetupCases)("creates the native $client MCP setup", (input) => {
  const result = mcpClientSetup({ client: input.client, origin: input.origin });
  expect(result.url).toBe(new URL("/mcp", input.origin).href);
  expect(result.registration[0]).toBe(input.binary);
  expect(result.registration).toContain(result.url);
  expect(JSON.stringify(result.configuration)).toContain(result.url);
});

test.each(invalidClientSetupCases)("rejects unsafe MCP setup $client $origin", (input) => {
  expect(McpClientSetupSchema.safeParse(input).success).toBe(false);
});

test.each(["/tmp/first-profile", "/tmp/second-profile"])(
  "isolates native client settings in %s",
  (home) => {
    const environment = clientVerificationEnvironment(home);
    expect(environment.HOME).toBe(home);
    expect(environment.CODEX_HOME).toBe(home);
    expect(environment.CLAUDE_CONFIG_DIR).toBe(home);
  },
);

test.each([
  "OPENAI_API_KEY",
  "ANTHROPIC_API_KEY",
  "GEMINI_API_KEY",
  "GOOGLE_APPLICATION_CREDENTIALS",
])("does not pass through provider credential %s", (key) => {
  expect(clientVerificationEnvironment("/tmp/isolated")[key]).toBeUndefined();
});

test.each(["http://127.0.0.1:7733", "https://titan.example.com"])(
  "keeps OpenCode registration and configuration in the pinned format: %s",
  (origin) => {
    const result = mcpClientSetup({ client: "opencode", origin });
    expect(result.registration).toEqual([
      "bun",
      "run",
      "titan",
      "client-install",
      "opencode",
      origin,
      "<project-folder>",
      "<profile-home>",
    ]);
    expect(result.configuration).toEqual({
      mcp: {
        titan: {
          type: "remote",
          url: `${origin}/mcp`,
          enabled: true,
          ...(origin.startsWith("http:") ? { oauth: false } : {}),
        },
      },
    });
  },
);

test.each(["http://127.0.0.1:7733", "https://titan.example.com"])(
  "keeps T3 Code registration and configuration in the pinned format: %s",
  (origin) => {
    const result = mcpClientSetup({ client: "t3code", origin });
    expect(result.registration).toEqual([
      "bun",
      "run",
      "titan",
      "client-install",
      "t3code",
      origin,
      "<project-folder>",
      "<profile-home>",
    ]);
    expect(result.configuration).toEqual({
      mcpServers: { titan: { url: `${origin}/mcp` } },
    });
  },
);
