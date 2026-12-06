import { expect, test } from "bun:test";
import { refusedDashboardRequest } from "../../factories/dashboard-guards.ts";
import { runPaging } from "../../factories/run-paging.ts";

test.each([21, 22])("keeps every saved run reachable across pages: %s", async (count) => {
  const result = await runPaging(count);
  expect(result.status).toBe(200);
  expect(result.first).toBe(20);
  expect(result.second).toBe(count - 20);
  expect(result.repeated).toBe(false);
  expect(result.ids).toEqual(result.expected);
  expect(result.more).toBeNull();
});

test.each([0, 20])("does not offer an empty next run page: %s", async (count) => {
  const result = await runPaging(count);
  expect(result.first).toBe(count);
  expect(result.second).toBeUndefined();
  expect(result.ids).toEqual(result.expected);
  expect(result.more).toBeNull();
});

test.each(["/dashboard?view=runs&after=wrong", "/dashboard?view=runs&after=a&after=b"])(
  "refuses an unsafe run page cursor: %s",
  async (path) => {
    expect((await refusedDashboardRequest(path, false)).status).toBe(400);
  },
);
