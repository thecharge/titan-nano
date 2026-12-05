import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { TitanClient } from "@titan/sdk";
import { mapCapped } from "@titan/streams";
import { CatalogResultSchema } from "@titan/types";
import { skill } from "./catalog.ts";
import { commandJourney } from "./commands.ts";
import { stageGuide } from "./documentation.ts";
import { workspaceRoot } from "./paths.ts";
import { mcpClient, serverFixture } from "./server.ts";

export const packageGuideCases = [
  {
    slug: "server-app",
    directory: "apps/server",
    name: "@titan/server-app",
  },
  {
    slug: "types",
    directory: "packages/types",
    name: "@titan/types",
  },
  {
    slug: "constants",
    directory: "packages/constants",
    name: "@titan/constants",
  },
  {
    slug: "config",
    directory: "packages/config",
    name: "@titan/config",
  },
  {
    slug: "streams",
    directory: "packages/streams",
    name: "@titan/streams",
  },
  {
    slug: "messages",
    directory: "packages/messages",
    name: "@titan/messages",
  },
  {
    slug: "sdk",
    directory: "packages/sdk",
    name: "@titan/sdk",
  },
  {
    slug: "catalog",
    directory: "packages/catalog",
    name: "@titan/catalog",
  },
  {
    slug: "telemetry",
    directory: "packages/telemetry",
    name: "@titan/telemetry",
  },
  {
    slug: "server",
    directory: "packages/server",
    name: "@titan/server",
  },
  {
    slug: "testing",
    directory: "testing",
    name: "@titan/testing",
  },
];

export async function packageDocumentationJourney() {
  const command = await commandJourney();
  const fixture = await serverFixture();
  const client = await mcpClient(fixture.server.url);
  try {
    const sdk = new TitanClient({ origin: fixture.server.url.origin });
    const created = await sdk.call("catalog.create", {
      requestKey: "package-guide-skill",
      content: { ...skill(), title: "Package guide skill" },
    });
    const read = await client.callTool({
      name: "skills_read",
      arguments: { id: created.result.id },
    });
    const record = CatalogResultSchema.parse(read.structuredContent).result;
    const parallel = await mapCapped([created.result.id, created.result.id], 2, (id) =>
      sdk.call("catalog.get", { id }),
    );
    const dashboard = await fetch(new URL("/dashboard", fixture.server.url));
    const openapi = await fetch(new URL("/openapi.json", fixture.server.url));
    await fixture.telemetry.flush();
    const telemetry = await sdk.call("telemetry.read", {});
    return {
      command,
      same: record.id === created.result.id && record.revision === created.result.revision,
      recordId: record.id,
      parallel: parallel.map((entry) => entry.result.id),
      title: record.content.title,
      dashboard: dashboard.status,
      openapi: openapi.status,
      telemetry: telemetry.result,
    };
  } finally {
    await client.close();
    await fixture.close();
  }
}

export async function writePackageGuide(slug: string, directory: string) {
  const id = `package-${slug}`;
  await stageGuide(id, [
    "- The local command started and stopped with real PostgreSQL.",
    "- The SDK created a skill. MCP read the same saved revision.",
    "- Two bounded parallel SDK reads returned the same saved skill.",
    "- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.",
    ...(slug === "testing"
      ? [
          "- Test data cleanup kept another workspace intact after normal shutdown and an injected stop failure.",
          "- Local and container file startup cases removed their own workspaces after source and child process shutdown.",
        ]
      : []),
    "- This is a workspace integration check. Full release and installed-package checks remain separate.",
  ]);
  const generated = await readFile(
    join(workspaceRoot, `.titan-delivery/documentation-stage/${id}.md`),
    "utf8",
  );
  await writeFile(join(workspaceRoot, directory, "README.md"), generated);
  const fixture = await serverFixture();
  try {
    const response = await fetch(new URL(`/dashboard?view=docs&doc=${id}`, fixture.server.url));
    return { generated, status: response.status, page: await response.text() };
  } finally {
    await fixture.close();
  }
}
