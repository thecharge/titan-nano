import { expect, test } from "bun:test";
import { prepareStaged } from "../../../tooling/scripts/prepare-staged.ts";
import { stagedPreparation } from "../../factories/staged-preparation.ts";

test.each(["code", "documents"])("stages checked %s before the snapshot", async (mode) => {
  const result = await stagedPreparation(mode, "pass");
  expect(result.code).toBe(0);
  expect(result.staged).toBe("formatted\n");
  expect(result.working).toBe("formatted\n");
  expect(result.private).toBe("keep this local\n");
  expect(result.calls.map((command) => command[1])).toEqual(["diff", "x", "add"]);
});

test.each(["code", "documents"])("keeps unstaged %s edits out of the index", async (mode) => {
  const result = await stagedPreparation(mode, "unstaged");
  expect(result.code).toBe(1);
  expect(result.staged).toBe("before\n");
  expect(result.working).toBe("keep my edit\n");
  expect(result.calls).toHaveLength(1);
});

test.each(["code", "documents"])("does not stage failed %s formatting", async (mode) => {
  const result = await stagedPreparation(mode, "failure");
  expect(result.code).toBe(1);
  expect(result.staged).toBe("before\n");
  expect(result.calls).toHaveLength(2);
});

test.each(["", "other"])("rejects an unknown preparation mode: %s", async (mode) => {
  expect(prepareStaged("/unused", mode)).rejects.toThrow();
});

test.each(["code", "documents"])("refuses %s links before formatting", async (mode) => {
  expect(stagedPreparation(mode, "symlink")).rejects.toThrow();
});

test.each(["code", "documents"])("leaves an empty %s index unchanged", async (mode) => {
  expect(
    await prepareStaged(
      "/unused",
      mode,
      async () => 99,
      async () => "",
    ),
  ).toBe(0);
});
