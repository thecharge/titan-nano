import { expect, test } from "bun:test";
import { racingProjectContexts, racingProjectOwners } from "../../factories/project-races.ts";

test.each(["self", "other"])(
  "keeps a project owner when owners remove %s at the same time",
  async (mode) => {
    const result = await racingProjectOwners(mode);
    expect(result).toMatchObject({ changed: 1, owners: 1, revision: 3 });
    expect(result.refused).toEqual([mode === "self" ? "REVISION_CONFLICT" : "NOT_FOUND"]);
  },
);

test.each(["private", "project"])(
  "allows separate harnesses to select %s spaces at the same time",
  async (mode) => {
    expect(await racingProjectContexts(mode, false)).toEqual({ changed: 2, refused: [], count: 2 });
  },
);

test.each(["private", "project"])(
  "refuses an outdated concurrent %s selection for one connection",
  async (mode) => {
    expect(await racingProjectContexts(mode, true)).toEqual({
      changed: 1,
      refused: ["REVISION_CONFLICT"],
      count: 1,
    });
  },
);
