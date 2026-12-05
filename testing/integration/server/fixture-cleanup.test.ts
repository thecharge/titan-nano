import { expect, test } from "bun:test";
import { fixtureCleanupJourney } from "../../factories/fixture-cleanup-cases.ts";

test.each(["empty", "seeded", "database-closed", "replacement"])(
  "removes only the completed fixture workspace: %s",
  async (mode) => {
    expect(await fixtureCleanupJourney(mode)).toEqual({
      removed: true,
      preserved: true,
      sameClose: true,
      failures: 0,
      unexpected: false,
    });
  },
);

test.each([
  { mode: "stop-error", failures: 1 },
  { mode: "telemetry-error", failures: 1 },
  { mode: "both-errors", failures: 2 },
])("removes fixture rows and reports shutdown failures: $mode", async ({ mode, failures }) => {
  expect(await fixtureCleanupJourney(mode)).toEqual({
    removed: true,
    preserved: true,
    sameClose: true,
    failures,
    unexpected: false,
  });
});
