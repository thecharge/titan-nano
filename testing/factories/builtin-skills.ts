import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { TitanWorkSkill, TitanWorkSkillTitle } from "@titan/messages";
import { CatalogListResultSchema, CatalogResultSchema } from "@titan/types";
import { changedGrants, mcpClient, serverFixture } from "./server.ts";

export async function builtinSkillJourney(mode: string) {
  const fixture = await serverFixture(true);
  const client = await mcpClient(fixture.server.url);
  try {
    const listed = CatalogListResultSchema.parse(
      CallToolResultSchema.parse(await client.callTool({ name: "skills_list", arguments: {} }))
        .structuredContent,
    ).result;
    const original = listed[0];
    if (!original) throw new Error("First-use skill is missing.");
    const read = CatalogResultSchema.parse(
      CallToolResultSchema.parse(
        await client.callTool({ name: "skills_read", arguments: { id: original.id } }),
      ).structuredContent,
    ).result;
    if (read.content.kind !== "skill") throw new Error("First-use record is not a skill.");
    const updated = await client.callTool({
      name: mode === "edit" ? "catalog_update" : "catalog_delete",
      arguments: {
        id: read.id,
        expectedRevision: read.revision,
        requestKey: `first-use-${mode}`,
        ...(mode === "edit"
          ? { content: { ...read.content, instructions: "Read the current team checks." } }
          : {}),
      },
    });
    const changed = CatalogResultSchema.parse(
      CallToolResultSchema.parse(updated).structuredContent,
    ).result;
    await fixture.catalog.initialize();
    await fixture.catalog.initializeOwner(fixture.identity, "Reopened workspace");
    const reopened = CatalogListResultSchema.parse(
      CallToolResultSchema.parse(await client.callTool({ name: "skills_list", arguments: {} }))
        .structuredContent,
    ).result;
    const pinned = CatalogResultSchema.parse(
      CallToolResultSchema.parse(
        await client.callTool({ name: "skills_read", arguments: { id: read.id, revision: 1 } }),
      ).structuredContent,
    ).result;
    return {
      initialCount: listed.length,
      title: read.content.title,
      nativeGuidance: read.content.instructions === TitanWorkSkill.trim(),
      titleMatches: read.content.title === TitanWorkSkillTitle,
      changedRevision: changed.revision,
      afterRestart: reopened.length,
      preservedEdit: mode !== "edit" || reopened[0]?.digest === changed.digest,
      historyPreserved: pinned.digest === read.digest,
    };
  } finally {
    await client.close();
    await fixture.server.stop(true);
    await fixture.telemetry.shutdown();
    await fixture.database.close();
  }
}

export async function refusedBuiltinChange(mode: string) {
  const fixture = await serverFixture(true);
  const client = await mcpClient(fixture.server.url);
  try {
    const [record] = await fixture.catalog.list(fixture.identity, { kind: "skill" });
    if (!record) throw new Error("First-use skill is missing.");
    const result = await changedGrants(fixture, mode, () =>
      client.callTool({
        name: "catalog_delete",
        arguments: { id: record.id, expectedRevision: record.revision, requestKey: mode },
      }),
    );
    return {
      refused: result.isError === true,
      revision: (await fixture.catalog.get(fixture.identity, { id: record.id })).revision,
      count: (await fixture.catalog.list(fixture.identity, {})).length,
    };
  } finally {
    await client.close();
    await fixture.server.stop(true);
    await fixture.telemetry.shutdown();
    await fixture.database.close();
  }
}
