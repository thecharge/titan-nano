import { expect, test } from "bun:test";
import { commandJourney, stageCommandGuide } from "../../factories/commands.ts";

test("runs the documented command journey and stages its guide", async () => {
  const journey = await commandJourney();
  expect(journey.ready).toContain("Titan is listening");
  expect(journey.status).toBe(200);
  expect(journey.result.structuredContent).toEqual({ result: journey.record });
  expect(journey.exit).toBe(0);
  await stageCommandGuide();
});
