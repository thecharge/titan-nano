import { afterAll, beforeAll, expect, test } from "bun:test";
import { FileSettings } from "@titan/constants";
import { FileMessages, SdkMessages } from "@titan/messages";
import { mapCapped, readFileBytes, readResponseBytes } from "@titan/streams";
import {
  chunkedLength,
  chunkedOutcome,
  closedReader,
  descriptorGrowth,
  fileLimitOutcome,
  leftoverAfterFailedWrite,
  linkedParentWrite,
  readGrowth,
  removeRoot,
  responseLimitOutcome,
  shortReadMatches,
  sizedFile,
  temporaryRoot,
  writtenContent,
} from "../../factories/stream-survivors.ts";

let root: string;

beforeAll(async () => {
  root = await temporaryRoot();
});
afterAll(async () => {
  await removeRoot(root);
});

test("refuses a linked parent without writing through it", async () => {
  const result = await linkedParentWrite();
  expect(result.error).toBeInstanceOf(RangeError);
  expect(result.written).toEqual([]);
});

test("closes every directory handle after a write", async () => {
  expect(await descriptorGrowth(5)).toBe(0);
});

test.each([1, 4, FileSettings.maximumBytes])(
  "accepts a response at its limit: %s",
  async (limit) => {
    const body = "a".repeat(Math.min(limit, 4));
    const bytes = await readResponseBytes(new Response(body), limit);
    expect(bytes.byteLength).toBe(body.length);
  },
);

test.each([-1, 1.5, FileSettings.maximumBytes + 1])(
  "refuses a response limit: %s",
  async (limit) => {
    await expect(readResponseBytes(new Response("a"), limit)).rejects.toBeInstanceOf(RangeError);
  },
);

test("returns no bytes for a response without a body", async () => {
  await expect(readResponseBytes(new Response(null), 4)).resolves.toEqual(new Uint8Array());
});

test.each([
  { chunks: ["ab", "cd"], limit: 4, length: 4 },
  { chunks: ["ab", "cd"], limit: 3, length: -1 },
  { chunks: ["abcd", "e"], limit: 4, length: -1 },
  { chunks: ["abc", "d"], limit: 4, length: 4 },
])("counts chunks against the limit: %j", async ({ chunks, limit, length }) => {
  expect(await chunkedLength(chunks, limit)).toBe(length);
});

test.each([0, 1, 4, 5])("reads a file of exactly its size: %s", async (size) => {
  const file = await sizedFile(root, `exact-${size}`, size);
  const limit = Math.max(size, 1);
  await expect(readFileBytes(file, limit).then((bytes) => bytes.length)).resolves.toBe(size);
});

test.each([1, 4])("refuses a file one byte over its limit: %s", async (limit) => {
  const file = await sizedFile(root, `over-${limit}`, limit + 1);
  await expect(readFileBytes(file, limit)).rejects.toBeInstanceOf(RangeError);
});

test("accepts the largest file limit", async () => {
  const file = await sizedFile(root, "largest", 4);
  await expect(
    readFileBytes(file, FileSettings.maximumBytes).then((bytes) => bytes.length),
  ).resolves.toBe(4);
});

test("refuses a directory as a file", async () => {
  await expect(readFileBytes(root, 4)).rejects.toBeInstanceOf(RangeError);
});

test("closes every file handle after reads", async () => {
  const file = await sizedFile(root, "handles", 4);
  expect(await readGrowth(file, 5)).toBe(0);
});

test.each([1, 8])("accepts a concurrency limit: %s", async (limit) => {
  await expect(mapCapped([1, 2, 3], limit, async (value) => value * 2)).resolves.toEqual([2, 4, 6]);
});

test("accepts the largest batch", async () => {
  const values = Array.from({ length: 4096 }, (_, index) => index);
  await expect(mapCapped(values, 8, async (value) => value).then((r) => r.length)).resolves.toBe(
    4096,
  );
});

test("reads a file that returns short reads to its end", async () => {
  expect(await shortReadMatches(root)).toBe(true);
});

test.each([
  [["abcde"], 5, "5"],
  [["a"], 1, "1"],
  [["abcdef"], 5, SdkMessages.limit],
  [["abc", "word"], 5, SdkMessages.limit],
  [["abc", "de"], 5, "5"],
  [["a"], FileSettings.maximumBytes, "1"],
  [[], 0, SdkMessages.limit],
])("response chunks %j with limit %d give %s", async (chunks, limit, expected) => {
  expect(await chunkedOutcome(chunks, limit)).toBe(expected);
});

test.each([0, 1.5, Number.NaN, FileSettings.maximumBytes + 1])(
  "refuses the response limit %d with the limit message",
  async (limit) => {
    expect(await responseLimitOutcome(limit)).toBe(SdkMessages.limit);
  },
);

test.each([0, 1.5, Number.NaN, FileSettings.maximumBytes + 1])(
  "refuses the file limit %d with the limit message",
  async (limit) => {
    const file = await sizedFile(root, "empty-limit", 0);
    expect(await fileLimitOutcome(file, limit)).toBe(FileMessages.limit);
  },
);

test("accepts a file limit of exactly one byte", async () => {
  const file = await sizedFile(root, "one-byte", 1);
  expect(await fileLimitOutcome(file, 1)).toBe("1");
});

test("writes the content it was given", async () => {
  expect(await writtenContent(root, "content", "hello")).toBe("hello");
});

test("leaves no temporary file after a failed write", async () => {
  expect(await leftoverAfterFailedWrite(root)).toEqual([]);
});

test("cancels and releases a reader on close", async () => {
  expect(await closedReader()).toEqual([true, false]);
});
