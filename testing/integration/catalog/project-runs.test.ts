import { expect, test } from "bun:test";
import {
  changedRunReplay,
  projectRunJourney,
  stoppedProjectRun,
} from "../../factories/project-runs.ts";

test.each(["release", "switch"])(
  "rechecks the selected project before run replay: %s",
  async (mode) => {
    expect(await changedRunReplay(mode)).toEqual({ error: "NOT_FOUND", id: true, revision: 1 });
  },
);

test.each(["active", "selected"])("keeps a run in its selected project: %s", async (mode) => {
  expect(await projectRunJourney(mode)).toEqual({
    read: null,
    events: null,
    claim: null,
    listed: 1,
    pinned: true,
  });
});

test.each(["private", "removed", "archived"])("hides a project run for %s", async (mode) => {
  expect(await projectRunJourney(mode)).toEqual({
    read: "NOT_FOUND",
    events: "NOT_FOUND",
    claim: "NOT_FOUND",
    listed: 0,
    pinned: true,
  });
});

test.each(["private", "archived", "removed"])(
  "stops owned work without returning lost inputs: %s",
  async (mode) => {
    expect(await stoppedProjectRun(mode)).toEqual({
      stopped: true,
      replayed: true,
      keys: ["id", "revision", "state"],
    });
  },
);
test.each(["participant", "outsider"])("refuses to stop another owner's run: %s", async (mode) => {
  expect(await stoppedProjectRun(mode)).toBe(
    mode === "participant" ? "NOT_FOUND" : "ACCESS_DENIED",
  );
});
