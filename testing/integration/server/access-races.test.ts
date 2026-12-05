import { expect, test } from "bun:test";
import { activeWriteBlocksAccessChange } from "../../factories/access-races.ts";
import {
  changedAccessCases,
  changedAccessWrite,
  changedAccountBinding,
} from "../../factories/auth.ts";

test.each(changedAccessCases)(
  "checks the sign-in version inside the write: %j",
  async ({ mode, transport }) => {
    expect(await changedAccessWrite(mode, transport)).toEqual({
      refused: 403,
      fresh: 200,
      refusedItems: 0,
      freshItems: 1,
    });
  },
);

test.each(["first", "second"])(
  "keeps access stable until an active write commits: %s",
  async () => {
    expect(await activeWriteBlocksAccessChange()).toEqual({
      writePaused: true,
      changeWaited: true,
      status: 200,
      revision: 1,
    });
  },
);

test.each(["api", "mcp", "sdk"])(
  "refuses a removed account inside the write: %s",
  async (transport) => {
    expect(await changedAccountBinding(transport)).toEqual({ status: 403, items: 0, active: true });
  },
);
