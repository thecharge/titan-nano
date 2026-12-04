import { expect, test } from "bun:test";
import { builtinSkillJourney, refusedBuiltinChange } from "../../factories/builtin-skills.ts";

test.each(["edit", "delete"])(
  "provides native guidance on first use and preserves %s on restart",
  async (mode) => {
    expect(await builtinSkillJourney(mode)).toEqual({
      initialCount: 1,
      title: "Work through Titan",
      nativeGuidance: true,
      titleMatches: true,
      changedRevision: 2,
      afterRestart: mode === "edit" ? 1 : 0,
      preservedEdit: true,
      historyPreserved: true,
    });
  },
);

test.each(["reader", "revoked"])(
  "refuses changes to native skills without current write access: %s",
  async (mode) => {
    expect(await refusedBuiltinChange(mode)).toEqual({ refused: true, revision: 1, count: 1 });
  },
);
