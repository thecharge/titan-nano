import { expect, test } from "bun:test";
import { dashboardCookie, refusedDashboardRequest } from "../../factories/dashboard-guards.ts";

test.each(["/", "/dashboard"])(
  "sets secure project cookies for a secure request to %s",
  async (path) => {
    const result = await dashboardCookie(path, "https:");
    expect(result.status).toBe(200);
    expect(result.cookies).toHaveLength(1);
    expect(result.cookies[0]).toEndWith("; Path=/; HttpOnly; SameSite=Strict; Secure");
  },
);

test.each(["/", "/dashboard"])(
  "keeps loopback project cookies usable over HTTP at %s",
  async (path) => {
    const result = await dashboardCookie(path, "http:");
    expect(result.status).toBe(200);
    expect(result.cookies).toHaveLength(1);
    expect(result.cookies[0]).toEndWith("; Path=/; HttpOnly; SameSite=Strict");
  },
);

test.each(["/dashboard?view=runs&view=runs", "/dashboard?kind=skill&kind=persona"])(
  "refuses duplicate dashboard query fields: %s",
  async (path) => {
    const result = await refusedDashboardRequest(path, false);
    expect(result.status).toBe(400);
    expect(result.records).toBe(0);
  },
);

test.each(["application/json", "text/plain"])(
  "refuses a non-form dashboard write: %s",
  async (type) => {
    const result = await refusedDashboardRequest(type, true);
    expect(result.status).toBe(403);
    expect(result.records).toBe(0);
  },
);
