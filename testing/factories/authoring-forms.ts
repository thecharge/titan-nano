import type { CatalogContent } from "@titan/types";
import type { serverFixture } from "./server.ts";

export const templateFormCases = [
  {
    fields: [
      ["field.status", "done"],
      ["field.count", "2"],
      ["field.ready", "true"],
    ],
    status: 200,
    text: "done / 2 / true",
  },
  {
    fields: [
      ["field.status", "done"],
      ["field.count", "0"],
      ["field.ready", "false"],
    ],
    status: 200,
    text: "done / 0 / false",
  },
  {
    fields: [
      ["field.status", "done"],
      ["field.count", ""],
      ["field.ready", ""],
    ],
    status: 200,
    text: "missing: count, ready",
  },
  { fields: [["field.extra", "value"]], status: 200, text: "unknown: extra" },
  { fields: [["field.count", "not a number"]], status: 400, text: "INVALID_INPUT" },
  { fields: [["field.ready", "yes"]], status: 400, text: "INVALID_INPUT" },
  {
    fields: [
      ["field.ready", "true"],
      ["field.ready", "false"],
    ],
    status: 400,
    text: "INVALID_INPUT",
  },
  { fields: [["other", "unexpected"]], status: 400, text: "INVALID_INPUT" },
];

export async function authoringForm(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  content: CatalogContent,
  fields: readonly string[][],
  revision = 1,
) {
  const record = await fixture.catalog.create(fixture.identity, {
    requestKey: crypto.randomUUID(),
    content,
  });
  const form = new URLSearchParams({ id: record.id, revision: String(revision) });
  for (const [key, value] of fields) form.append(key ?? "", value ?? "");
  const response = await fetch(new URL("/dashboard/templates.render", fixture.server.url), {
    method: "POST",
    headers: { origin: fixture.server.url.origin },
    body: form,
  });
  return { status: response.status, text: await response.text() };
}
