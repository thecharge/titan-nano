import { beforeAll, expect, test } from "bun:test";
import { ReleaseMessages } from "@titan/messages";
import { buildFixture } from "../../factories/build.ts";
import { stageGuide } from "../../factories/documentation.ts";
import {
  completeDocumentationPackage,
  refusedDocumentationPackage,
} from "../../factories/documentation-package.ts";
import { portableBoundary, portableGuideJourney } from "../../factories/portable-documentation.ts";

let checkedPackages = 0;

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
test.each(["file", "parent"])("refuses guide input reached through a link: %s", async (mode) => {
  await expect(portableBoundary(mode)).rejects.toThrow();
});
test.each([
  { mode: "inline", guides: ["dashboard-catalog"] },
  { mode: "reference", guides: ["dashboard-catalog"] },
  { mode: "reference-first", guides: ["dashboard-catalog"] },
  { mode: "shared", guides: ["dashboard-catalog", "other-guide"] },
])("packs every declared guide and only its checked images: $mode", async ({ mode, guides }) => {
  expect(await completeDocumentationPackage(mode)).toEqual({
    guides: [...guides],
    images: ["dashboard-skill.png"],
    unusedBytes: false,
  });
  checkedPackages++;
});
test.each([
  "missing-manifest",
  "missing-output",
  "missing-input",
  "missing-receipt",
  "changed-output",
  "changed-input",
  "missing-image",
  "changed-image",
  "wrong-receipt",
  "unknown-image",
  "external-image",
  "duplicate-id",
  "duplicate-stage",
  "borrowed-image-proof",
  "linked-image",
  "oversized-images",
  "oversized-guides",
])("refuses an incomplete package without replacing saved outputs: %s", async (mode) => {
  expect(await refusedDocumentationPackage(mode)).toEqual({
    refused: true,
    message: ReleaseMessages.documentation,
    archive: "Retain the prior archive fixture.",
    plugin: "Retain the prior plugin fixture.",
    leftovers: [],
  });
  checkedPackages++;
});
test("writes the checked installed documentation guide", async () => {
  expect(checkedPackages).toBe(21);
  await stageGuide("installed-documentation", [
    "The tests built and packed the real server, installed it in a private folder, and started it from an empty working folder.",
    "They removed the test source and staged guide folders before requesting documentation.",
    "The installed server rendered the checked guide, code highlighting, and test results. Its image bytes matched the saved image.",
    "Changed source text, changed output text, changed image bytes, and missing images were refused.",
    "A failed guide read returned a server error. A later request recovered after valid bytes were restored with the same timestamp and size.",
    "Project root aliases preserved guides. Linked source files and linked input folders did not copy private fixture bytes.",
    "Packaging refused missing, changed, duplicate, and linked guide inputs before replacing earlier archive and plugin files.",
    "Only images used by checked guides were included. Each image needed a matching record from the guide that used it.",
    "These are local fixture checks. They do not prove signed releases or automatic upgrades.",
  ]);
});
