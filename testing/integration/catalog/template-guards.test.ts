import { afterAll, beforeAll, expect, test } from "bun:test";
import {
  escapingCases,
  fieldErrors,
  templateContent,
  templateValues,
} from "../../factories/authoring.ts";
import { serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
beforeAll(async () => {
  fixture = await serverFixture();
});
afterAll(async () => {
  await fixture?.server.stop(true);
  await fixture?.telemetry.shutdown();
  await fixture?.database.close();
});

test.each(fieldErrors)(
  "refuses unchecked fields before template output: %j",
  async ({ values, missing, unknown, invalid }) => {
    const record = await fixture.catalog.create(fixture.identity, {
      requestKey: crypto.randomUUID(),
      content: templateContent(),
    });
    expect(
      await fixture.catalog.render(fixture.identity, { id: record.id, revision: 1, values }),
    ).toMatchObject({
      status: "needs-input",
      text: "",
      missing,
      unknown,
      invalid,
    });
  },
);
test.each(escapingCases)(
  "keeps inserted template text inert: %j",
  async ({ format, value, expected }) => {
    const record = await fixture.catalog.create(fixture.identity, {
      requestKey: crypto.randomUUID(),
      content: {
        ...templateContent(format),
        body: "{{status}}",
        fields: [{ key: "status", type: "string" }],
      },
    });
    expect(
      (
        await fixture.catalog.render(fixture.identity, {
          id: record.id,
          revision: 1,
          values: { status: value },
        })
      ).text,
    ).toBe(expected);
  },
);
test.each([100, 200])("refuses unbounded template output: %s", async (count) => {
  const record = await fixture.catalog.create(fixture.identity, {
    requestKey: crypto.randomUUID(),
    content: {
      ...templateContent("email"),
      body: "{{status}}".repeat(count),
      fields: [{ key: "status", type: "string" }],
    },
  });
  await expect(
    fixture.catalog.render(fixture.identity, {
      id: record.id,
      revision: 1,
      values: { status: "x".repeat(16384) },
    }),
  ).rejects.toMatchObject({ code: "INVALID_INPUT" });
});
test.each(["first", "second"])("keeps a pinned template version after edits: %s", async () => {
  const record = await fixture.catalog.create(fixture.identity, {
    requestKey: crypto.randomUUID(),
    content: templateContent(),
  });
  await fixture.catalog.update(fixture.identity, {
    id: record.id,
    expectedRevision: 1,
    requestKey: crypto.randomUUID(),
    content: { ...templateContent(), body: "Changed {{status}}" },
  });
  expect(
    (
      await fixture.catalog.render(fixture.identity, {
        id: record.id,
        revision: 1,
        values: templateValues,
      })
    ).text,
  ).toBe("Status: done / 2 / true");
});
