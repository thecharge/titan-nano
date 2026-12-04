import { afterAll, beforeAll, expect, test } from "bun:test";
import { TitanClient } from "@titan/sdk";
import { CatalogResultSchema, TemplateRenderResultSchema } from "@titan/types";
import {
  escapingCases,
  fieldErrors,
  invalidAuthoring,
  scriptContent,
  scriptLanguages,
  templateContent,
  templateFormats,
  templateValues,
} from "../../factories/authoring.ts";
import { authoringForm, templateFormCases } from "../../factories/authoring-forms.ts";
import { authoringBrowser } from "../../factories/browser-process.ts";
import { componentEvent } from "../../factories/components.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { api, changedGrants, mcpClient, serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
let mcp: Awaited<ReturnType<typeof mcpClient>>;
let sdk: TitanClient;
let browsers = 0;
beforeAll(async () => {
  fixture = await serverFixture();
  mcp = await mcpClient(fixture.server.url);
  sdk = new TitanClient({ origin: fixture.server.url.origin });
});
afterAll(async () => {
  await mcp?.close();
  await fixture?.server.stop(true);
  await fixture?.telemetry.shutdown();
  await fixture?.database.close();
});

test.each(scriptLanguages)("authors native scripts without a toolchain: %s", async (language) => {
  const before = await sdk.call("events.read", {});
  const input = { requestKey: crypto.randomUUID(), content: scriptContent(language) };
  const saved = await sdk.call("catalog.create", input);
  expect(
    CatalogResultSchema.parse(
      (await mcp.callTool({ name: "catalog_create", arguments: input })).structuredContent,
    ),
  ).toEqual(saved);
  expect((await sdk.call("catalog.get", { id: saved.result.id })).result.content).toEqual(
    input.content,
  );
  expect(await componentEvent(fixture, before.result.cursor)).toContain(saved.result.id);
  const edited = await sdk.call("catalog.update", {
    id: saved.result.id,
    expectedRevision: 1,
    requestKey: crypto.randomUUID(),
    content: { ...input.content, code: "changed source" },
  });
  expect(edited.result.revision).toBe(2);
  expect(
    (await sdk.call("catalog.get", { id: saved.result.id, revision: 1 })).result.content,
  ).toEqual(input.content);
  expect(
    (await sdk.call("catalog.list", { kind: "script", search: input.content.title })).result.map(
      (record) => record.id,
    ),
  ).toContain(saved.result.id);
  expect(
    (
      await sdk.call("catalog.delete", {
        id: saved.result.id,
        expectedRevision: 2,
        requestKey: crypto.randomUUID(),
      })
    ).result.state,
  ).toBe("retired");
});
test.each(templateFormats)(
  "authors and renders pinned %s templates across clients",
  async (format) => {
    const content = templateContent(format);
    const response = await api(fixture.server.url, "catalog.create", {
      requestKey: crypto.randomUUID(),
      content,
    });
    expect(response.status).toBe(200);
    const record = CatalogResultSchema.parse(await response.json()).result;
    const input = { id: record.id, revision: 1, values: templateValues };
    const result = await sdk.call("templates.render", input);
    expect(result.result).toMatchObject({
      status: "ready",
      text: "Status: done / 2 / true",
      format,
    });
    expect(
      TemplateRenderResultSchema.parse(
        (await mcp.callTool({ name: "templates_render", arguments: input })).structuredContent,
      ),
    ).toEqual(result);
    await sdk.call("catalog.update", {
      id: record.id,
      expectedRevision: 1,
      requestKey: crypto.randomUUID(),
      content: { ...content, body: "Changed {{status}}" },
    });
    expect(await sdk.call("templates.render", input)).toEqual(result);
    expect((await sdk.call("templates.render", { ...input, revision: 2 })).result.text).toBe(
      "Changed done",
    );
    expect(
      (
        await sdk.call("catalog.delete", {
          id: record.id,
          expectedRevision: 2,
          requestKey: crypto.randomUUID(),
        })
      ).result.state,
    ).toBe("retired");
  },
);
test.each(fieldErrors)(
  "returns typed field errors without partial output: %j",
  async ({ values, missing, unknown, invalid }) => {
    const record = await sdk.call("catalog.create", {
      requestKey: crypto.randomUUID(),
      content: templateContent(),
    });
    expect(
      (await sdk.call("templates.render", { id: record.result.id, revision: 1, values })).result,
    ).toMatchObject({ status: "needs-input", text: "", missing, unknown, invalid });
  },
);
test.each(invalidAuthoring)("refuses invalid native authoring: %j", async (content) => {
  const input = { requestKey: crypto.randomUUID(), content };
  expect((await api(fixture.server.url, "catalog.create", input)).status).toBe(400);
  expect((await mcp.callTool({ name: "catalog_create", arguments: input })).isError).toBe(true);
});
test.each(escapingCases)("escapes inserted values for %s", async ({ format, value, expected }) => {
  const record = await sdk.call("catalog.create", {
    requestKey: crypto.randomUUID(),
    content: {
      ...templateContent(format),
      body: "{{status}}",
      fields: [{ key: "status", type: "string" }],
    },
  });
  expect(
    (
      await sdk.call("templates.render", {
        id: record.result.id,
        revision: 1,
        values: { status: value },
      })
    ).result.text,
  ).toBe(expected);
});
test.each([100, 200])(
  "refuses oversized rendered output before accumulating it: %s",
  async (count) => {
    const record = await sdk.call("catalog.create", {
      requestKey: crypto.randomUUID(),
      content: {
        ...templateContent("email"),
        body: "{{status}}".repeat(count),
        fields: [{ key: "status", type: "string" }],
      },
    });
    await expect(
      sdk.call("templates.render", {
        id: record.result.id,
        revision: 1,
        values: { status: "x".repeat(16384) },
      }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT", status: 400 });
  },
);
test.each(["script", "template"])(
  "does not render a different or unavailable item: %s",
  async (kind) => {
    const record = await sdk.call("catalog.create", {
      requestKey: crypto.randomUUID(),
      content: kind === "script" ? scriptContent() : templateContent(),
    });
    const input = { id: record.result.id, revision: kind === "script" ? 1 : 99, values: {} };
    await expect(sdk.call("templates.render", input)).rejects.toMatchObject({ code: "NOT_FOUND" });
  },
);
test.each(["reader", "revoked"])("checks current authoring grants: %s", async (mode) => {
  const record = await sdk.call("catalog.create", {
    requestKey: crypto.randomUUID(),
    content: templateContent(),
  });
  await changedGrants(fixture, mode, async () => {
    await expect(
      sdk.call("catalog.create", { requestKey: crypto.randomUUID(), content: scriptContent() }),
    ).rejects.toMatchObject({ code: "ACCESS_DENIED" });
    expect(
      await sdk
        .call("templates.render", {
          id: record.result.id,
          revision: 1,
          values: templateValues,
        })
        .then(
          (result) => result.result.status,
          (error) => error.code,
        ),
    ).toBe(mode === "reader" ? "ready" : "ACCESS_DENIED");
  });
});

test.each([
  { kind: "script", width: 1440 },
  { kind: "script", width: 320 },
  { kind: "template", width: 1440 },
  { kind: "template", width: 320 },
])(
  "authors and previews native content in the browser: %j",
  async ({ kind, width }) => {
    const result = await authoringBrowser(fixture.server.url, kind, width);
    expect(result.errors).toEqual([]);
    expect(result.external).toEqual([]);
    expect(result.violations).toEqual([]);
    expect(result.overflow).toBe(false);
    expect(result.executed).toBe(false);
    expect(result.version).toBe(true);
    expect(result.highlighted > 0).toBe(kind === "script");
    expect(result.text).toContain(kind === "script" ? "Browser source" : "3 / true");
    browsers++;
  },
  20000,
);

test.each(templateFormCases)(
  "checks typed template dashboard submissions: %j",
  async ({ fields, status, text }) => {
    const result = await authoringForm(fixture, templateContent(), fields);
    expect(result.status).toBe(status);
    expect(result.text).toContain(text);
  },
);
test.each(["script", "missing-version"])(
  "does not render unavailable dashboard inputs: %s",
  async (kind) => {
    const result = await authoringForm(
      fixture,
      kind === "script" ? scriptContent() : templateContent(),
      [],
      kind === "script" ? 1 : 99,
    );
    expect(result.status).toBe(404);
  },
);

test("stages the checked script and template guide", async () => {
  expect(browsers).toBe(4);
  await stageGuide("native-authoring", [
    "Eleven script languages passed draft creation, saved reads, edits, history, search, archive, and stream checks.",
    "Seven template formats passed pinned rendering through the SDK and MCP.",
    "Invalid fields and oversized output were refused. Current access rules applied to saved versions.",
    "Script and template forms passed at 320 and 1440 CSS pixels without measured accessibility violations, overflow, or external requests.",
    "The browser displayed script highlighting and refused script execution in rendered template values.",
    "Script execution and workflow template binding remain unfinished.",
  ]);
});
