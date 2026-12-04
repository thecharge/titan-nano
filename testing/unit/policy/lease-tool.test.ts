import { expect, test } from "bun:test";
import { LeaseProofMessages } from "@titan/messages";
import { changedLeaseTool } from "../../factories/lease-proof.ts";

test.each(["empty", "file", "link", "depth"])(
  "refuses an unchecked proof tool folder: %s",
  async (mode) => {
    await expect(changedLeaseTool(mode)).rejects.toThrow(LeaseProofMessages.toolChanged);
  },
);
