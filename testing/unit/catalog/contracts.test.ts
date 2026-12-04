import { expect, test } from "bun:test";
import { checkWorkflow } from "@titan/catalog";
import { CatalogContentSchema, CreateCatalogSchema, UpdateCatalogSchema } from "@titan/types";
import {
  invalidContents,
  invalidWorkflows,
  skill,
  skillId,
  validContents,
  validWorkflows,
} from "../../factories/catalog.ts";

test.each(validContents)("accepts distinct catalog content: $kind", (content) => {
  expect(CatalogContentSchema.parse(content)).toEqual(content);
});

test.each(invalidContents)("rejects invalid catalog content: $kind", (content) => {
  expect(CatalogContentSchema.safeParse(content).success).toBe(false);
});

test.each(validWorkflows)("accepts an acyclic workflow: %#", (content) => {
  expect(() => checkWorkflow(content)).not.toThrow();
});

test.each(invalidWorkflows)("rejects unresolved workflow ordering: %#", (content) => {
  expect(() => checkWorkflow(content)).toThrow();
});

test.each(["first-request", "second-request"])(
  "requires a bounded request key: %s",
  (requestKey) => {
    expect(CreateCatalogSchema.safeParse({ requestKey, content: skill() }).success).toBe(true);
  },
);

test.each(["", "x".repeat(129)])("rejects an invalid request key: %#", (requestKey) => {
  expect(CreateCatalogSchema.safeParse({ requestKey, content: skill() }).success).toBe(false);
});

test.each([1, 2])("accepts a pinned expected revision: %s", (expectedRevision) => {
  expect(
    UpdateCatalogSchema.safeParse({
      id: skillId,
      expectedRevision,
      requestKey: "update",
      content: skill(),
    }).success,
  ).toBe(true);
});

test.each([0, -1])("rejects an invalid expected revision: %s", (expectedRevision) => {
  expect(
    UpdateCatalogSchema.safeParse({
      id: skillId,
      expectedRevision,
      requestKey: "update",
      content: skill(),
    }).success,
  ).toBe(false);
});
