import { expect, test } from "bun:test";
import { catalogDecisionFixture } from "../../factories/catalog-decisions.ts";

test.each(["zod", "@modelcontextprotocol/sdk"])(
  "finds a dependency decision in the active design: %s",
  async (name) => {
    expect(await catalogDecisionFixture({ [name]: "1.0.0" }, `Use ${name}.`)).toEqual([]);
  },
);

test.each(["zod", "@modelcontextprotocol/sdk"])(
  "reports a missing dependency decision: %s",
  async (name) => {
    expect(
      await catalogDecisionFixture({ [name]: "1.0.0" }, "No dependency was selected."),
    ).toEqual([name]);
  },
);

test.each([null, { zod: 123 }])("rejects malformed catalog metadata: %#", async (catalog) => {
  await expect(catalogDecisionFixture(catalog, "Use zod.")).rejects.toBeInstanceOf(Error);
});
