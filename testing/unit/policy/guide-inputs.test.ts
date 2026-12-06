import { expect, test } from "bun:test";
import { HookCheckCommands } from "@titan/constants";
import { validGuideImages } from "../../../tooling/scripts/check-documentation-inputs.ts";

test.each([
  "![About](/dashboard-images/installed-about.png)",
  "![About](installed-about.png)",
  "![About][image]\n\n[image]: /dashboard-images/installed-about.png",
  "# A guide without an image",
])("accepts registered guide images: %#", (input) => {
  expect(validGuideImages(input)).toBe(true);
});

test.each([
  "![About](../../../../../../dashboard-images/installed-about.png)",
  "![Private](/private/source.png)",
  "![About][image]\n\n[image]: ../installed-about.png",
  "![About](missing.png)",
])("refuses changed or unknown guide image paths: %#", (input) => {
  expect(validGuideImages(input)).toBe(false);
});

test("runs the guide input check before the full suite in hooks", () => {
  expect(HookCheckCommands).toContainEqual(["bun", "run", "check:documentation-inputs"]);
});
