import { expect, test } from "bun:test";
import { ErrorCode, RunLimits } from "@titan/constants";
import { boundedRunInputs, refusedRunShape } from "../../factories/run-inputs.ts";

test.each([
  { mode: "at-limit", inputs: RunLimits.inputs },
  { mode: "below-limit", inputs: RunLimits.inputs - 1 },
])(
  "accepts the unique input boundary: $mode",
  async ({ mode, inputs }) => {
    await expect(boundedRunInputs(mode)).resolves.toEqual({
      inputs,
      unique: inputs,
      steps: RunLimits.steps,
      replay: true,
    });
  },
  15000,
);

test.each(["fanout", "depth"])("counts unique pinned run inputs with repeated %s", async (mode) => {
  await expect(boundedRunInputs(mode)).resolves.toEqual({
    inputs: 3,
    unique: 3,
    steps: RunLimits.steps,
    replay: true,
  });
});

test.each(["over-one", "over-two"])(
  "refuses excess unique run inputs: %s",
  async (mode) => {
    await expect(boundedRunInputs(mode)).rejects.toMatchObject({ code: ErrorCode.dependencies });
  },
  15000,
);

test.each(["empty", "too-many-steps", "wrong-kind"])(
  "refuses a workflow that cannot run: %s",
  async (mode) => {
    await expect(refusedRunShape(mode)).rejects.toMatchObject({ code: ErrorCode.dependencies });
  },
);
