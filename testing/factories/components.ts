import { ComponentDefinitionSchema } from "@titan/types";
import { eventStream } from "./events.ts";
import type { serverFixture } from "./server.ts";

export const componentKinds = ["api", "mcp-http", "mcp-stdio", "script"];
export function componentContent(type = "api") {
  return ComponentDefinitionSchema.parse({
    kind: "component",
    schemaVersion: 1,
    title: `Fixture ${type}`,
    instructions: "Describe the component and check its grants before use.",
    connection: {
      type,
      endpoint: type === "api" || type === "mcp-http" ? "https://example.invalid/mcp" : "",
      command: type === "mcp-stdio" ? "not-installed-mcp" : "",
      args: type === "mcp-stdio" ? ["--fixture"] : [],
      language: type === "script" ? "not-installed-language" : "",
      code: type === "script" ? "print('fixture')" : "",
      timeoutMs: 30000,
      concurrency: 1,
    },
    settings: [{ key: "region", value: "test", secretRef: null }],
    routes: [{ key: "inspect", target: "inspect", description: "Read the test item." }],
  });
}
export const invalidComponents = [
  {
    ...componentContent(),
    connection: {
      ...componentContent().connection,
      endpoint: "https://user:password@example.invalid",
    },
  },
  {
    ...componentContent(),
    connection: { ...componentContent().connection, endpoint: "http://remote.invalid" },
  },
  { ...componentContent(), connection: { ...componentContent().connection, concurrency: 9 } },
  { ...componentContent(), connection: { ...componentContent().connection, timeoutMs: 300001 } },
  {
    ...componentContent(),
    connection: { ...componentContent().connection, code: "mixed transport" },
  },
  {
    ...componentContent(),
    settings: [
      { key: "key", value: "raw-value", secretRef: "10000000-0000-4000-8000-000000000003" },
    ],
  },
  {
    ...componentContent(),
    settings: [
      { key: "same", value: "", secretRef: null },
      { key: "same", value: "", secretRef: null },
    ],
  },
  { ...componentContent(), routes: [...componentContent().routes, ...componentContent().routes] },
  { ...componentContent(), schemaVersion: 2 },
];

export async function componentEvent(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  after: string,
) {
  const response = await eventStream(fixture, after);
  const reader = response.body?.getReader();
  try {
    return new TextDecoder().decode((await reader?.read())?.value);
  } finally {
    await reader?.cancel();
  }
}
