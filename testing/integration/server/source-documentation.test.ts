import { expect, test } from "bun:test";
import { sourceDocumentation } from "../../factories/source-documentation.ts";

test.each(["first", "second"])(
  "loads checked installed text and images in the source server: %s",
  async (mode) => {
    expect(await sourceDocumentation(mode)).toEqual({ status: 200, guide: true, image: 200 });
  },
);
test.each(["input", "output", "missing", "image"])(
  "refuses changed installed content in the source server: %s",
  async (mode) => {
    const result = await sourceDocumentation(mode);
    expect(result.image).toBe(404);
  },
);
test.each([
  { mode: "malformed", status: 500 },
  { mode: "file-error", status: 500 },
  { mode: "link", status: 400 },
])("refuses unsafe installed archives in the source server: %j", async ({ mode, status }) => {
  expect((await sourceDocumentation(mode)).status).toBe(status);
});
