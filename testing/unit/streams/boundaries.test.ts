import { expect, test } from "bun:test";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FileSettings, ParallelWork } from "@titan/constants";
import { atomicWrite, mapCapped, readFileBytes, readResponseBytes } from "@titan/streams";
import { chunkedStream } from "../../factories/chunked-stream.ts";

class MaximumSized extends Uint8Array {
  override get byteLength(): number {
    return FileSettings.maximumBytes;
  }
}

test("accepts a write exactly at the byte limit", async () => {
  const directory = await mkdtemp(join(tmpdir(), "titan-boundary-"));
  await expect(
    atomicWrite(join(directory, "limit.bin"), new MaximumSized()),
  ).resolves.toBeUndefined();
});

test.each([0, -1, 1.5, Number.NaN, FileSettings.maximumBytes + 1])(
  "rejects unsafe response limits: %s",
  async (limit) => {
    await expect(readResponseBytes(new Response("abc"), limit)).rejects.toBeInstanceOf(RangeError);
  },
);

test("reads a response with a limit of one byte", async () => {
  expect(await readResponseBytes(new Response("a"), 1)).toEqual(new Uint8Array([97]));
});

test("refuses an already aborted response read", async () => {
  await expect(
    readResponseBytes(new Response("abc"), 8, AbortSignal.abort()),
  ).rejects.toBeDefined();
});

test("returns no bytes for a response without a body", async () => {
  expect(await readResponseBytes(new Response(null), 8)).toEqual(new Uint8Array());
});

test.each([
  ["single chunk over the limit", ["abcd"], 3],
  ["second chunk over the remaining limit", ["ab", "cd"], 3],
])("refuses a response past its limit: %s", async (_name, chunks, limit) => {
  await expect(
    readResponseBytes(new Response(chunkedStream(chunks)), limit),
  ).rejects.toBeInstanceOf(RangeError);
});

test("accepts chunks that exactly fill the limit", async () => {
  expect(
    new TextDecoder().decode(await readResponseBytes(new Response(chunkedStream(["ab", "cd"])), 4)),
  ).toBe("abcd");
});

test("reads a file with a limit of one byte and an empty file", async () => {
  const directory = await mkdtemp(join(tmpdir(), "titan-boundary-"));
  const one = join(directory, "one.txt");
  const empty = join(directory, "empty.txt");
  await writeFile(one, "a");
  await writeFile(empty, "");
  expect((await readFileBytes(one, 1)).toString()).toBe("a");
  expect((await readFileBytes(empty, 1)).length).toBe(0);
});

test("refuses a file one byte over its limit", async () => {
  const directory = await mkdtemp(join(tmpdir(), "titan-boundary-"));
  const file = join(directory, "over.txt");
  await writeFile(file, "abcd");
  await expect(readFileBytes(file, 3)).rejects.toBeInstanceOf(RangeError);
});

test("accepts the largest concurrency and item count", async () => {
  const values = Array.from({ length: ParallelWork.maximumItems }, (_, index) => index);
  const results = await mapCapped(values, ParallelWork.maximumConcurrency, async (value) => value);
  expect(results.length).toBe(ParallelWork.maximumItems);
});
