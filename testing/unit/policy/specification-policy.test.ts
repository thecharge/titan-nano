import { expect, test } from "bun:test";
import { inspectSpecificationInput } from "../../../tooling/scripts/specification-input.ts";
import {
  invalidSpecificationPolicyCases,
  validSpecificationPolicyCases,
} from "../../factories/specification-policy.ts";

test.each(validSpecificationPolicyCases)(
  "accepts checked specification policy: $name",
  ({ input }) => {
    expect(inspectSpecificationInput(input)).toEqual([]);
  },
);
test.each(invalidSpecificationPolicyCases)(
  "rejects broken specification policy: $name",
  ({ input, reason }) => {
    expect(inspectSpecificationInput(input).some((error) => error.includes(reason))).toBe(true);
  },
);
