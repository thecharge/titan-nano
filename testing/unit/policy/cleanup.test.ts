import { expect, test } from "bun:test";
import {
  checkedTestCleanupTarget,
  testCleanupOwner,
} from "../../../tooling/scripts/test-cleanup-policy.ts";
import {
  cleanupLabelCases,
  invalidCleanupTargets,
  validCleanupTargets,
} from "../../factories/cleanup.ts";

test.each(cleanupLabelCases)("checks exact fixture ownership: %#", ({ labels, owned }) => {
  expect(testCleanupOwner(labels)).toBe(owned);
});
test.each(validCleanupTargets)("accepts a declared cleanup target: $id", (target) => {
  expect(checkedTestCleanupTarget(target)).toEqual(target);
});
test.each(invalidCleanupTargets)("preserves non-fixture data: $id", (target) => {
  expect(() => checkedTestCleanupTarget(target)).toThrow();
});
