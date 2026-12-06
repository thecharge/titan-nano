import { expect, test } from "bun:test";
import {
  changedConnectionForm,
  invalidConnectionHistory,
  pagedConnections,
} from "../../factories/project-connections.ts";

test.each(["select", "release"])(
  "changes an owned harness connection through the dashboard: %s",
  async (mode) => {
    expect(await changedConnectionForm(mode)).toEqual({
      status: 303,
      currentUnchanged: true,
      targetRevision: 2,
      targetPrivate: mode === "release",
      targetActive: mode !== "release",
    });
  },
);

test.each([
  { mode: "invalid", status: 400 },
  { mode: "duplicate", status: 400 },
  { mode: "stale", status: 409 },
  { mode: "foreign", status: 409 },
])("refuses an unsafe connection edit: $mode", async ({ mode, status }) => {
  expect(await changedConnectionForm(mode)).toEqual({
    status,
    currentUnchanged: true,
    targetRevision: 1,
    targetPrivate: true,
    targetActive: true,
  });
});

test.each(["page", "history"])("pages saved connection details: %s", async (mode) => {
  expect(await pagedConnections(mode)).toEqual({
    status: 200,
    nextStatus: 200,
    nextPage: mode === "page",
    older: mode === "history",
    firstVersion: mode === "history",
    nextHasPage: false,
  });
});

test.each([
  { contextId: "wrong" },
  { contextId: "00000000-0000-4000-8000-000000000001", limit: 0 },
  { contextId: "00000000-0000-4000-8000-000000000001", before: 0 },
  {
    contextId: "00000000-0000-4000-8000-000000000001",
    identityId: "00000000-0000-4000-8000-000000000002",
  },
])("refuses an unsafe connection history query: %j", async (input) => {
  expect(await invalidConnectionHistory(input)).toBe(400);
});
