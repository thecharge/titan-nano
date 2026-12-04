import { beforeAll, expect, test } from "bun:test";
import { buildFixture } from "../../factories/build.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { portableBoundary, portableGuideJourney } from "../../factories/portable-documentation.ts";

beforeAll(async () => {
  await buildFixture();
});
test.each(["first", "second", "plugin-first", "plugin-second"])(
  "serves checked installed guides without the source tree: %s",
  async (mode) => {
    expect(await portableGuideJourney(mode)).toEqual({
      status: 200,
      guide: true,
      results: true,
      highlight: true,
      imageStatus: 200,
      imageMatches: true,
    });
  },
);
test.each(["input", "output"])("refuses changed installed guide content: %s", async (mode) => {
  expect(await portableGuideJourney(mode)).toEqual({
    status: 200,
    guide: false,
    results: false,
    highlight: false,
    imageStatus: 404,
    imageMatches: false,
  });
});
test.each(["recover-json", "recover-schema"])(
  "recovers after a refused documentation read without a timestamp change: %s",
  async (mode) => {
    const result = await portableGuideJourney(mode);
    expect(Reflect.get(result, "firstStatus")).toBe(500);
    expect(result).toMatchObject({
      status: 200,
      guide: true,
      results: true,
      highlight: true,
      imageStatus: 200,
      imageMatches: true,
    });
  },
);
test.each(["image", "image-missing"])("refuses changed installed image bytes: %#", async (mode) => {
  expect(await portableGuideJourney(mode)).toEqual({
    status: 200,
    guide: true,
    results: true,
    highlight: true,
    imageStatus: 404,
    imageMatches: false,
  });
});

test.each(["root-first", "root-second"])(
  "keeps guides when the project root has a path alias: %s",
  async (mode) => {
    expect(await portableBoundary(mode)).toEqual({ guides: 1, privateBytes: false, images: 1 });
  },
);
test.each(["file", "parent"])("omits guide input reached through a link: %s", async (mode) => {
  expect(await portableBoundary(mode)).toEqual({ guides: 0, privateBytes: false, images: 0 });
});
test("writes the checked installed documentation guide", async () => {
  await stageGuide("installed-documentation", [
    "The tests built and packed the real server, installed it in a private folder, and started it from an empty working folder.",
    "They removed the test source and staged guide folders before requesting documentation.",
    "The installed server rendered the checked guide, code highlighting, and test results. Its image bytes matched the saved image.",
    "Changed source text, changed output text, changed image bytes, and missing images were refused.",
    "A failed guide read returned a server error. A later request recovered after valid bytes were restored with the same timestamp and size.",
    "Project root aliases preserved guides. Linked source files and linked input folders did not copy private fixture bytes.",
    "These are local fixture checks. They do not prove signed releases or automatic upgrades.",
  ]);
});
