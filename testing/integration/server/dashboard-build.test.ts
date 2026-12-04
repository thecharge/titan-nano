import { expect, test } from "bun:test";
import { dashboardBuildFailure, dashboardBuildSource } from "../../factories/dashboard-build.ts";

test.each(["first", "second"])(
  "builds a checked browser asset through the public package: %s",
  async () => {
    const source = await dashboardBuildSource();
    expect(source).toContain("DOMContentLoaded");
    expect(source).toContain("data-picker");
  },
);
test.each(["First failed build process", "Second failed build process"])(
  "refuses an unavailable browser build: %s",
  async (message) => {
    await expect(dashboardBuildFailure(message)).rejects.toThrow(message);
  },
);
