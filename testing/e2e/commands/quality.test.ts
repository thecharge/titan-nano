import { expect, test } from "bun:test";
import {
  qualityCommand,
  qualityCommandCases,
  stageQualityGuide,
} from "../../factories/quality-guide.ts";

let checked = 0;

test.each(qualityCommandCases)(
  "runs the public quality command: %s",
  async (command) => {
    expect(await qualityCommand(command)).toBe(0);
    checked++;
  },
  30000,
);

test("generates the quality guide after all public checks pass", async () => {
  expect(checked).toBe(qualityCommandCases.length);
  await stageQualityGuide();
});
