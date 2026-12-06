import { expect, test } from "bun:test";
import { workspaceDocumentation } from "../../factories/workspace-documentation.ts";

test.each(["default", "explicit"])("serves checked workspace documentation: %s", async (mode) => {
  expect(await workspaceDocumentation(mode)).toEqual({
    status: 200,
    guide: true,
    results: true,
    image: 200,
    png: true,
  });
});

test.each(["input", "output", "receipt", "linked-root"])(
  "refuses changed or redirected workspace documentation: %s",
  async (mode) => {
    expect(await workspaceDocumentation(mode)).toEqual({
      status: 200,
      guide: false,
      results: false,
      image: 404,
      png: false,
    });
  },
);

test.each(["unknown-image", "unknown-extension"])(
  "keeps images restricted to the registered names: %s",
  async (mode) => {
    expect(await workspaceDocumentation(mode)).toEqual({
      status: 200,
      guide: true,
      results: true,
      image: 404,
      png: false,
    });
  },
);
