import { expect, test } from "bun:test";
import {
  admissionJourney,
  admissionTransports,
  changedAdmission,
  competingAdmission,
  deniedAdmission,
  exhaustedAdmission,
  isolatedAdmission,
  legacyAdmissionSettings,
  mixedAdmission,
  refusedAdmissionWrite,
  retainedAdmission,
} from "../../factories/admission.ts";

test.each(admissionTransports)("shares the request limit through %s", async (transport) => {
  const result = await admissionJourney(transport);
  expect(result.calls).toEqual(["ok", "ok", "REQUEST_LIMIT"]);
  expect(result.status).toBe(429);
  expect(Number(result.retry)).toBeGreaterThan(0);
  expect(Number(result.retry)).toBeLessThanOrEqual(60);
});

test.each([1, 2])("admits only the last available competing call: %s", async (limit) => {
  expect(await competingAdmission(limit)).toEqual([200, 429]);
});

test.each(["api", "mcp"])(
  "keeps the request count after server replacement: %s",
  async (transport) => {
    expect(await retainedAdmission(transport)).toBe("REQUEST_LIMIT");
  },
);

test.each(["reader", "revoked"])(
  "checks current grants before the request limit: %s",
  async (role) => {
    expect(await deniedAdmission(role)).toBe(403);
  },
);

test.each(["limit", "expiry"])("admits again after a checked window change: %s", async (mode) => {
  expect(await changedAdmission(mode)).toEqual({ refused: "REQUEST_LIMIT", next: "ok" });
});

test.each(["person", "workspace"])("keeps request windows separate by %s", async (mode) => {
  const result = await isolatedAdmission(mode);
  expect(result.own).toBe("REQUEST_LIMIT");
  expect(result.other).toBe("ok");
  expect(result.rows).toEqual([{ used: 1 }]);
});

test.each(["catalog.create", "settings.update", "events.read", "runs.events"])(
  "limits calls before field checks: %s",
  async (operation) => {
    expect(await exhaustedAdmission(operation)).toEqual({ refused: 429, health: 200 });
  },
);

test.each(["mcp", "sdk"])(
  "shares a count across all three clients with %s second",
  async (transport) => {
    expect(await mixedAdmission(transport)).toEqual(["ok", "ok", "REQUEST_LIMIT"]);
  },
);

test.each(["api", "mcp"])(
  "keeps request settings when an older client saves through %s",
  async (transport) => {
    expect(await legacyAdmissionSettings(transport)).toEqual({ limit: 7, window: 5000 });
  },
);

test.each(["First limited write", "Second limited write"])(
  "keeps a refused write safe to retry: %s",
  async (title) => {
    const result = await refusedAdmissionWrite(title);
    expect(result.status).toBe(429);
    expect(result.before).toBe(0);
    expect(result.created.result.content.title).toBe(title);
    expect(result.created).toEqual(result.replay);
  },
);
