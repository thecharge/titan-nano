import { expect, test } from "bun:test";
import { documentLinkProblems } from "../../../tooling/scripts/document-links.ts";
import { inspectPlainText } from "../../../tooling/scripts/plain-text.ts";
import { inspectSpecificationInput } from "../../../tooling/scripts/specification-input.ts";
import {
  documentLinkCases,
  invalidSpecificationCases,
  missingDocument,
  plainDocumentCases,
  specificationFixture,
} from "../../factories/documents.ts";

test.each(plainDocumentCases)("checks plain document text: %#", ({ text, findings }) => {
  expect(inspectPlainText(text, "guide.md", new Set(["1.1"])).length).toBe(findings);
});

test.each(documentLinkCases)("checks document link targets: %#", async ({ text, findings }) => {
  expect((await documentLinkProblems("guide.md", text, missingDocument)).length).toBe(findings);
});

test.each([false, true])("accepts consistent specification mappings: complete=%s", (complete) => {
  expect(inspectSpecificationInput(specificationFixture(complete))).toEqual([]);
});

test.each(invalidSpecificationCases)(
  "rejects missing mappings and false task closure: %#",
  (input) => {
    expect(inspectSpecificationInput(input).length).toBeGreaterThan(0);
  },
);
