import { afterAll, beforeAll, expect, test } from "bun:test";
import { StreamProbe } from "@titan/constants";
import {
  probeExit,
  removeRoot,
  sizedFile,
  temporaryRoot,
} from "../../factories/stream-survivors.ts";

let root: string;

beforeAll(async () => {
  root = await temporaryRoot();
});
afterAll(async () => {
  await removeRoot(root);
});

test.each(Object.entries(StreamProbe.sources).filter(([name]) => !name.includes("ile")))(
  "probe finishes with exit zero: %s",
  async (_name, source) => {
    expect(await probeExit(source)).toBe(0);
  },
);

test("probe reads a file to its end", async () => {
  const file = await sizedFile(root, "probe", 3);
  expect(await probeExit(StreamProbe.sources.file, file)).toBe(0);
});

test("probe reads an empty file to its end", async () => {
  const file = await sizedFile(root, "probe-empty", 0);
  expect(await probeExit(StreamProbe.sources.emptyFile, file)).toBe(0);
});
