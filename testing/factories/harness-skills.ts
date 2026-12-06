import { createHash } from "node:crypto";
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { Discovery } from "@titan/constants";
import { TitanWorkSkill, TitanWorkSkillTitle } from "@titan/messages";
import {
  CatalogListResultSchema,
  CatalogResultSchema,
  DiscoveryResultSchema,
  OperationSchemas,
} from "@titan/types";
import { skill } from "./catalog.ts";
import { mcpClient } from "./server.ts";

export async function harnessSkills(base: URL, name: string) {
  const client = await mcpClient(base, `scripted-${name}`);
  try {
    const discovery = DiscoveryResultSchema.parse(
      CallToolResultSchema.parse(
        await client.callTool({
          name: "capabilities_list",
          arguments: { limit: Discovery.maximum },
        }),
      ).structuredContent,
    ).result;
    const starters = CatalogListResultSchema.parse(
      CallToolResultSchema.parse(
        await client.callTool({ name: "skills_list", arguments: { search: TitanWorkSkillTitle } }),
      ).structuredContent,
    ).result;
    const starter = starters[0];
    if (!starter) throw new Error("Titan did not provide its built-in work skill.");
    const guidance = CatalogResultSchema.parse(
      CallToolResultSchema.parse(
        await client.callTool({ name: "skills_read", arguments: { id: starter.id } }),
      ).structuredContent,
    ).result;
    const created = CatalogResultSchema.parse(
      CallToolResultSchema.parse(
        await client.callTool({
          name: "catalog_create",
          arguments: {
            requestKey: crypto.randomUUID(),
            content: { ...skill(), title: `Recorded skill for ${name}` },
          },
        }),
      ).structuredContent,
    ).result;
    const listed = CatalogListResultSchema.parse(
      CallToolResultSchema.parse(
        await client.callTool({
          name: "skills_list",
          arguments: { search: created.content.title },
        }),
      ).structuredContent,
    ).result;
    const read = CatalogResultSchema.parse(
      CallToolResultSchema.parse(
        await client.callTool({
          name: "skills_read",
          arguments: { id: created.id, revision: created.revision },
        }),
      ).structuredContent,
    ).result;
    return {
      level: "scripted MCP session; real server and PostgreSQL; no native model selection",
      contracts: createHash("sha256")
        .update(
          JSON.stringify(
            Object.entries(OperationSchemas).map(([operation, schemas]) => ({
              operation,
              tool: schemas.toolName,
              input: schemas.input.toJSONSchema(),
              output: schemas.output.toJSONSchema(),
            })),
          ),
        )
        .digest("hex"),
      operations: discovery.capabilities.map((entry) => entry.tool).sort(),
      completeDiscovery: discovery.nextOffset === null,
      listed: listed.length,
      revision: read.revision,
      content: read.content,
      sameRecord: created.id === read.id && created.digest === read.digest,
      nativeGuidance:
        guidance.content.kind === "skill" &&
        guidance.content.instructions === TitanWorkSkill.trim(),
    };
  } finally {
    await client.close();
  }
}
