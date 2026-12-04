import { expect, test } from "bun:test";
import { releaseArchiveFiles } from "../../../tooling/scripts/release-archive.ts";

const files = [
  "package/package.json",
  "package/main.js",
  "package/LICENSE",
  "package/documentation.json",
  "package/NOTICE",
  "package/THIRD_PARTY_NOTICES",
];
test.each([false, true])("accepts complete server files with root directory=%s", (directory) => {
  expect(
    releaseArchiveFiles(
      directory ? ["package/", ...files] : files,
      directory ? ["d", "-", "-", "-", "-", "-", "-"] : ["-", "-", "-", "-", "-", "-"],
    ).sort(),
  ).toEqual([...files].sort());
});
test.each([
  { names: [...files, "package/.env"], types: ["-", "-", "-", "-", "-", "-", "-"] },
  { names: files, types: ["-", "l", "-", "-", "-", "-"] },
  { names: [...files, "package/main.js"], types: ["-", "-", "-", "-", "-", "-", "-"] },
  { names: ["package/../main.js", ...files.slice(1)], types: ["-", "-", "-", "-", "-", "-"] },
  { names: files.slice(0, 4), types: ["-", "-", "-", "-"] },
  { names: files.slice(0, 5), types: ["-", "-", "-", "-", "-"] },
  { names: files, types: ["-", "-", "-", "-", "-"] },
])("rejects unsafe or incomplete server inventory: $names", ({ names, types }) => {
  expect(() => releaseArchiveFiles(names, types)).toThrow("single-server file contract");
});
