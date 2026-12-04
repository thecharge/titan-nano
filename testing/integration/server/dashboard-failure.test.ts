import { expect, test } from "bun:test";
import { dashboardDatabaseFailure } from "../../factories/dashboard-failure.ts";

test.each(["/dashboard", "/dashboard?view=settings"])(
  "serves a dashboard while its database is reachable: %s",
  async (path) => {
    expect(await dashboardDatabaseFailure(path, false)).toEqual({
      status: 200,
      databaseUrl: false,
      databaseError: false,
      internal: false,
    });
  },
);

test.each(["/dashboard", "/dashboard?view=settings"])(
  "reports a server failure without exposing database details: %s",
  async (path) => {
    expect(await dashboardDatabaseFailure(path, true)).toEqual({
      status: 500,
      databaseUrl: false,
      databaseError: false,
      internal: true,
    });
  },
);
