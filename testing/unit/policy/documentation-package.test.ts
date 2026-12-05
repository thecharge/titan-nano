import { expect, test } from "bun:test";
import { ReleaseMessages } from "@titan/messages";
import {
  completeDocumentationPackage,
  refusedDocumentationInputs,
} from "../../factories/documentation-package.ts";

test.each([
  { mode: "inline", guides: ["dashboard-catalog"] },
  { mode: "shared", guides: ["dashboard-catalog", "other-guide"] },
])("keeps every checked guide and its used images: $mode", async ({ mode, guides }) => {
  expect(await completeDocumentationPackage(mode)).toEqual({
    guides: [...guides],
    images: ["dashboard-skill.png"],
    unusedBytes: false,
  });
});

test.each([
  "changed-input",
  "changed-output",
  "changed-image",
  "borrowed-image-proof",
  "missing-manifest",
  "oversized-images",
  "oversized-guides",
])("blocks invalid guide input: %s", async (mode) => {
  await expect(refusedDocumentationInputs(mode)).rejects.toThrow(ReleaseMessages.documentation);
});
