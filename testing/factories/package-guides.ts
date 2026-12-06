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
    slug: "storage",
    directory: "packages/storage",
    name: "@titan/storage",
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
    slug: "extension-kit",
    directory: "packages/extension-kit",
    name: "@titan/extension-kit",
  },
  {
    slug: "adapter-github",
    directory: "packages/adapter-github",
    name: "@titan/adapter-github",
  },
  {
    slug: "adapter-gitlab",
    directory: "packages/adapter-gitlab",
    name: "@titan/adapter-gitlab",
  },
  {
    slug: "adapter-jira",
    directory: "packages/adapter-jira",
    name: "@titan/adapter-jira",
  },
  {
    slug: "adapter-slack",
    directory: "packages/adapter-slack",
    name: "@titan/adapter-slack",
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
    await dashboard.arrayBuffer();
    const openapi = await fetch(new URL("/openapi.json", fixture.server.url));
    await openapi.arrayBuffer();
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
    ...(["catalog", "storage"].includes(slug)
      ? [
          "- Artifact index reads retained user and project facts after reopening the catalog. Private paths and object keys stayed hidden.",
          "- Root registration retained user and project folders after reopening the catalog. Reader and missing-project approval requests were refused.",
          "- Index reads refused another user and a removed project member. These checks did not upload or download files through Titan.",
        ]
      : []),
    ...(slug === "storage"
      ? [
          "- Real files passed bounded writes, partial writes, and stored checksum checks.",
          "- Excess bytes and changed checksums were refused.",
          "- Checked directory access refused symbolic links and stayed on an opened folder after its path changed.",
          "- Opaque object keys used exclusive private writes and read-only revision reads. Symbolic and hard links were refused.",
          "- Root identity checks refused nested directories and kept both caller handles open.",
          "- Private Linux mount namespaces checked separate bind mounts and refused overlapping backing folders.",
          "- File transfer operations are not connected to the service. Installed storage and full recovery checks remain open.",
        ]
      : []),
    ...(["catalog", "storage", "server", "sdk"].includes(slug)
      ? [
          "- HTTP, MCP, and SDK calls registered user and project roots and read seeded artifact metadata. Replies hid folder paths and object keys.",
          "- Service calls refused reader approval, symbolic links, private user reads, and removed project members. These checks did not transfer file bytes.",
          "- Wide and narrow browser pages registered user and project folders, searched seeded metadata, and selected revision facts. Reader and symbolic link approvals were refused.",
        ]
      : []),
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
