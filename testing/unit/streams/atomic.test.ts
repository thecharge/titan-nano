import { expect, test } from "bun:test";
import { FileSettings } from "@titan/constants";
import {
  atomicFileFixture,
  atomicRefusalFixture,
  atomicRenameFailure,
} from "../../factories/atomic-files.ts";

test.each([{ contents: "New record" }, { contents: new Uint8Array([0, 1, 255]) }])(
  "writes private complete records without temporary residue: %#",
  async ({ contents }) => {
    const result = await atomicFileFixture(contents);
    expect(result.contents).toEqual(Buffer.from(contents));
    expect(result.entries).toEqual(["record"]);
    expect(result.mode).toBe(0o600);
  },
);

test.each(["linked-parent", "missing-parent"])(
  "refuses an unsafe or missing parent: %s",
  async (mode) => {
    await expect(atomicRefusalFixture(mode)).rejects.toBeInstanceOf(Error);
  },
);

test.each(["First failed rename", "Second failed rename"])(
  "cleans up after refused replacement: %s",
  async (contents) => {
    expect(await atomicRenameFailure(contents)).toEqual({ failed: true, entries: ["record"] });
  },
);

test.each([
  { contents: "x".repeat(FileSettings.maximumBytes + 1) },
  { contents: new Uint8Array(FileSettings.maximumBytes + 1) },
])("refuses excessive file data: %#", async ({ contents }) => {
  await expect(atomicFileFixture(contents)).rejects.toBeInstanceOf(RangeError);
});
