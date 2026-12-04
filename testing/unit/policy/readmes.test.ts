import { expect, test } from "bun:test";
import { ReadmeFinding } from "@titan/constants";
import { inspectReadme } from "../../../tooling/scripts/package-readmes.ts";
import { readmeFixture } from "../../factories/readmes.ts";

test.each(["@titan/catalog", "@titan/server"])(
  "accepts named package sections: %s",
  async (name) => {
    expect(await inspectReadme(name, readmeFixture(name))).toEqual([]);
  },
);

test.each(["@titan/catalog", "@titan/server"])(
  "rejects the wrong package title: %s",
  async (name) => {
    expect(await inspectReadme(name, readmeFixture("@titan/other"))).toContain(ReadmeFinding.Title);
  },
);

test.each(["## Limits", "## Verification"])("rejects a missing section: %s", async (section) => {
  expect(
    await inspectReadme(
      "@titan/server",
      readmeFixture("@titan/server").replace(section, "## Other"),
    ),
  ).toContain(ReadmeFinding.Sections);
});

test.each(["# @titan/server\n\n## Limits\n", "# @titan/server\n\n## Limits\n\n## Other\n"])(
  "rejects empty section text: %#",
  async (text) => {
    expect(await inspectReadme("@titan/server", text)).toContain(ReadmeFinding.EmptySection);
  },
);
