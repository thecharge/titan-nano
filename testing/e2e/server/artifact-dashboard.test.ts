import { expect, test } from "bun:test";
import {
  artifactDashboardForm,
  artifactDashboardRead,
  artifactMetadataDashboard,
  artifactRootDashboard,
} from "../../factories/artifact-dashboard.ts";

test.each([
  { scope: "user", mode: "ready", pending: false },
  { scope: "user", mode: "pending", pending: true },
  { scope: "project", mode: "ready", pending: false },
  { scope: "project", mode: "pending", pending: true },
])("reads ready and pending metadata: $scope $mode", async ({ scope, mode, pending }) => {
  expect(await artifactDashboardRead(scope, mode)).toEqual({
    status: 200,
    privateLocation: false,
    privateObject: false,
    named: true,
    pending,
  });
});
test.each(["peer", "missing-revision"])("refuses artifact dashboard reads: %s", async (mode) => {
  expect(await artifactDashboardRead("user", mode)).toEqual({
    status: 404,
    privateLocation: false,
    privateObject: false,
    named: false,
    pending: false,
  });
});
test.each(["duplicate", "extra"])("refuses changed artifact form fields: %s", async (mode) => {
  expect(await artifactDashboardForm(mode)).toBe(400);
});

test.each([
  { narrow: false, scope: "user" },
  { narrow: true, scope: "user" },
  { narrow: false, scope: "project" },
  { narrow: true, scope: "project" },
])("registers artifact roots in the browser: $scope $narrow", async ({ narrow, scope }) => {
  const result = await artifactRootDashboard(narrow, scope, "ready");
  expect(result).toMatchObject({
    status: 303,
    scope,
    privateLocation: false,
    overflow: false,
    errors: [],
  });
  expect(result.rootId).toBeString();
});
test.each([
  { narrow: false, mode: "reader", status: 403 },
  { narrow: true, mode: "reader", status: 403 },
  { narrow: false, mode: "linked", status: 400 },
  { narrow: true, mode: "linked", status: 400 },
])("refuses root approval in the browser: $mode $narrow", async ({ narrow, mode, status }) => {
  expect(await artifactRootDashboard(narrow, "user", mode)).toMatchObject({
    status,
    rootId: null,
    privateLocation: false,
    overflow: false,
    errors: [],
  });
});
test.each([
  { narrow: false, scope: "user" },
  { narrow: true, scope: "user" },
  { narrow: false, scope: "project" },
  { narrow: true, scope: "project" },
])("reads artifact revision facts in the browser: $scope $narrow", async ({ narrow, scope }) => {
  const result = await artifactMetadataDashboard(narrow, scope);
  expect(result).toMatchObject({
    selected: true,
    checksum: true,
    privateLocation: false,
    privateObject: false,
    overflow: false,
    errors: [],
  });
  expect(result.metadata).toContain('"bytes": 4');
  expect(result.root).toContain('"active": true');
});
