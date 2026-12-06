import { expect, test } from "bun:test";
import { stageGuide } from "../../factories/documentation.ts";
import {
  abandonedRun,
  boundedRenewal,
  cancelledRun,
  cappedRunClaim,
  competingClaims,
  exhaustedRun,
  expiredClaim,
  fullRunBytes,
  fullRunHistory,
  invalidRunHistory,
  lateRunReport,
  privateRun,
  refusedRenewal,
  refusedRun,
  renewedRun,
  retiredRunInput,
  revokedRun,
  revokedRunStream,
  runCapacity,
  runJourney,
  runStream,
  runsInBrowser,
  stoppedRunForm,
  visibleRunPage,
} from "../../factories/runs.ts";

test.each(["persona", "skill"])(
  "runs pinned work through MCP, SDK, HTTP and restart: %s",
  async (mode) => {
    expect(await runJourney(mode)).toEqual({
      replay: true,
      recovered: true,
      state: "awaiting-review",
      pinned: true,
      attempts: [1, 1],
    });
  },
);
test.each(["token", "session", "revision", "dependency"])(
  "rejects an unsafe task report or claim: %s",
  async (mode) => {
    expect(await refusedRun(mode)).toBe(409);
  },
);
test.each(["first", "second"])("allows exactly one competing claim: %s", async (mode) => {
  expect(await competingClaims(mode)).toEqual({ winners: 1, attempts: 1, revision: 2, mode });
});

test.each(["outsider", "unknown"])("hides foreign and unknown runs: %s", async (mode) => {
  expect(await privateRun(mode)).toEqual({ refused: true, visible: 0 });
});
test.each(["first", "second"])(
  "closes protected run streams after input revocation: %s",
  async (mode) => {
    expect(await revokedRunStream(mode)).toEqual({ first: 1, closed: true, mode });
  },
);
test.each(["first", "second"])(
  "bounds active work without blocking another owner: %s",
  async (mode) => {
    expect(await runCapacity(mode)).toEqual({ status: 503, other: true, mode });
  },
);
test.each(["first", "second"])(
  "keeps exhausted tasks visible without retrying: %s",
  async (mode) => {
    expect(await exhaustedRun(mode)).toEqual({
      failed: true,
      attempts: 3,
      refused: true,
      status: 200,
      mode,
    });
  },
);
test.each(["first", "second"])("checks current pinned input access for runs: %s", async (mode) => {
  expect(await revokedRun(mode)).toEqual({ denied: true, list: 0, claimDenied: true, mode });
});
test.each(["first", "second"])("fences an expired harness claim: %s", async (mode) => {
  expect(await expiredClaim(mode)).toEqual({
    rejected: true,
    attempts: 2,
    tokenChanged: true,
    mode,
  });
});
test.each(["first", "second"])("cancels work without accepting later claims: %s", async (mode) => {
  expect(await cancelledRun(mode)).toEqual({ state: "cancelled", refused: true, mode });
});

test.each([1100, 320])(
  "authors and reports tasks in an accessible dashboard: %s",
  async (width) => {
    expect(await runsInBrowser(width)).toEqual({
      reported: 1,
      ready: 1,
      blocked: 0,
      audit: ["Workflow started", "Task claimed", "Claim extended", "Result saved"],
      auditTimes: 4,
      overflow: false,
      violations: [],
    });
  },
);
test.each(["replay", "initial"])("streams saved run changes through the SDK: %s", async (mode) => {
  expect(await runStream(mode)).toEqual({
    revision: mode === "replay" ? 2 : 1,
    entry: true,
    action: mode === "replay" ? "runs.claim" : "runs.start",
  });
});

test("writes the checked workflow run guide", async () => {
  await stageGuide("workflow-runs", [
    "The tests created pinned workflow runs through MCP and reported work through the SDK.",
    "Real PostgreSQL retained results after server replacement. Competing claims had exactly one winner.",
    "Stale tokens, wrong sessions, stale revisions, and revoked inputs were refused.",
    "Three failed attempts stopped further claims and remained visible in the dashboard.",
    "Desktop and 320-pixel browser journeys saved results with no measured overflow or accessibility findings.",
    "SDK event streams replayed saved run changes. Harness reports did not grant review or release approval.",
    "HTTP and MCP extended live claims. SDK retries kept the same saved result and one attempt.",
    "Expired claims, wrong tokens, foreign sessions, stale versions, and excessive durations were refused.",
  ]);
});

test.each(["mcp", "http"])("rejects a report after its run time limit through %s", async (mode) => {
  expect(await lateRunReport(mode)).toEqual({ refused: true, revision: 2, step: "running" });
});

test.each([1, 300])("caps a %s-second claim at its run deadline", async (seconds) => {
  expect(await cappedRunClaim(seconds)).toEqual({ bounded: true, active: true, attempts: 1 });
});

test.each([
  { kind: "workflow", transport: "mcp" },
  { kind: "workflow", transport: "http" },
  { kind: "skill", transport: "mcp" },
  { kind: "skill", transport: "http" },
  { kind: "persona", transport: "mcp" },
  { kind: "persona", transport: "http" },
])("refuses new runs with retired $kind through $transport", async ({ kind, transport }) => {
  expect(await retiredRunInput(kind, transport)).toEqual({
    refused: true,
    count: 1,
    retained: true,
    replay: true,
  });
});

test.each([
  { mode: "cancel", status: 200, state: "cancelled", history: 129, revision: 129 },
  { mode: "complete", status: 200, state: "awaiting-review", history: 129, revision: 129 },
  { mode: "renew", status: 503, state: "running", history: 128, revision: 128 },
  { mode: "continue", status: 503, state: "running", history: 128, revision: 128 },
])("keeps recovery possible at the history limit: $mode", async ({ mode, ...expected }) => {
  expect(await fullRunHistory(mode)).toEqual(expected);
});

test.each(["queued", "running"])(
  "reserves final history only for closed runs: %s",
  async (state) => {
    expect(await invalidRunHistory(state)).toBe(false);
  },
);

test.each([
  { mode: "cancel", status: 200, state: "cancelled", unchanged: false },
  { mode: "complete", status: 200, state: "awaiting-review", unchanged: false },
  { mode: "escaped", status: 200, state: "awaiting-review", unchanged: false },
  { mode: "over-cancel", status: 409, state: "running", unchanged: true },
  { mode: "over-complete", status: 409, state: "running", unchanged: true },
  { mode: "renew", status: 409, state: "running", unchanged: true },
  { mode: "continue", status: 409, state: "running", unchanged: true },
])("keeps recovery possible at the byte limit: $mode", async ({ mode, ...expected }) => {
  expect(await fullRunBytes(mode)).toEqual({ ...expected, retained: true });
});

test.each(["mcp", "http"])(
  "renews active claims through %s and replays through SDK",
  async (mode) => {
    expect(await renewedRun(mode)).toEqual({
      extended: true,
      token: true,
      attempts: 1,
      replay: true,
      action: "runs.renew",
      reported: "reported",
    });
  },
);

test.each(["session", "token", "revision", "missing", "expired", "runtime"])(
  "refuses invalid claim renewal: %s",
  async (mode) => {
    expect(await refusedRenewal(mode)).toBe(409);
  },
);
test.each(["too-long", "zero"])("refuses invalid renewal time: %s", async (mode) => {
  expect(await refusedRenewal(mode)).toBe(400);
});

test.each(["runtime", "shorter"])(
  "bounds renewed claims without reducing time: %s",
  async (mode) => {
    expect(await boundedRenewal(mode)).toEqual({ bounded: true, attempts: 1 });
  },
);

test.each(["skill", "workflow"])("pages visible runs after revoked %s input", async (mode) => {
  expect(await visibleRunPage(mode)).toEqual({ count: 1, title: "Visible workflow" });
});

test.each(["owner", "participant"])("stops three abandoned claims from %s", async (mode) => {
  expect(await abandonedRun(mode)).toEqual({
    state: "failed",
    attempts: 3,
    token: null,
    expiresAt: null,
    history: 5,
    refused: true,
  });
});

test.each([
  { mode: "first", status: 303, state: "cancelled" },
  { mode: "second", status: 303, state: "cancelled" },
  { mode: "origin", status: 403, state: "queued" },
  { mode: "missing", status: 404, state: "queued" },
])("stops a run through its owner recovery form: $mode", async ({ mode, status, state }) => {
  expect(await stoppedRunForm(mode)).toEqual({ status, state });
});
