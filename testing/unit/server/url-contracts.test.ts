import { expect, test } from "bun:test";
import { malformedUrlContractCases, urlContractCases } from "../../factories/url-contracts.ts";

test.each(urlContractCases)("retains the published URL contract for $name", ({ schema }) => {
  expect(schema.toJSONSchema()).toMatchObject({ type: "string", format: "uri" });
});

test.each(malformedUrlContractCases)(
  "returns a checked failure for malformed $name: $value",
  ({ schema, value }) => {
    expect(schema.safeParse(value).success).toBe(false);
  },
);
