import { expect, test } from "bun:test";
import { transportFailure } from "../../factories/mcp-transport-failures.ts";

test.each(["empty", "cancel", "direct-cancel", "cancel-error"])(
  "closes an MCP session after %s",
  async (mode) => {
    const result = await transportFailure(mode);
    expect(result.closed).toBe(1);
    expect(result.status).toBeLessThan(400);
  },
);
test.each([
  { mode: "throw", status: 500 },
  { mode: "read", status: 200 },
])("closes an MCP session after a transport failure: %s", async ({ mode, status }) => {
  const result = await transportFailure(mode);
  expect(result.closed).toBe(1);
  expect(result.status).toBe(status);
  expect(result.bodyFailure).toBe(mode === "read" ? "Synthetic reader failure" : "");
});
