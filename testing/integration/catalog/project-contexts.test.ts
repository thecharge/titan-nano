import { expect, test } from "bun:test";
import {
  changedContextRequest,
  contextReplay,
  fullProjectContexts,
} from "../../factories/project-context-checks.ts";

test.each(["reuse", "release"])(
  "keeps project connections bounded while allowing %s",
  async (mode) => {
    expect(await fullProjectContexts(mode)).toMatchObject({
      active: true,
      projectId: null,
      revision: mode === "reuse" ? 2 : 1,
    });
  },
);

test.each(["full", "over"])(
  "refuses a new project connection when the store is %s",
  async (mode) => {
    await expect(fullProjectContexts(mode)).rejects.toMatchObject({ code: "UNAVAILABLE" });
  },
);

test.each(["select", "release"])(
  "returns a saved %s result without changing current selection",
  async (mode) => {
    expect(await contextReplay(mode)).toEqual({ equal: true, current: 2 });
  },
);

test.each(["context", "revision"])(
  "refuses a reused project selection key with a changed %s",
  async (mode) => {
    expect(await changedContextRequest(mode)).toEqual({ code: "REVISION_CONFLICT", retained: 1 });
  },
);
