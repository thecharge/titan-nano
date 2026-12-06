import { expect, test } from "bun:test";
import { savedSourceInventory, savedWorkspaceInventory } from "../../factories/source-inventory.ts";

test.each([
  { mode: "unicode", text: "export const value = '🙂';" },
  { mode: "empty", text: "" },
])("reads owned source roots and excludes generated files: %s", async ({ mode, text }) => {
  const result = await savedSourceInventory(mode);
  expect(result.map(([file]) => file)).toEqual([
    "apps/server/main.ts",
    "packages/types/src/index.tsx",
    "testing/unit/example.test.ts",
    "tooling/scripts/check.ts",
  ]);
  expect(result[0]?.[1]).toBe(text);
  expect(result.some(([, source]) => source === "private")).toBe(false);
});

test.each(["package-oversized", "app-oversized"])(
  "refuses an oversized owned source: %s",
  async (mode) => {
    await expect(savedSourceInventory(mode)).rejects.toThrow();
  },
);

test.each(["root", "empty"])("reads a root without child workspaces: %s", async (mode) => {
  const result = await savedWorkspaceInventory(mode);
  expect(result.map(({ directory }) => directory)).toEqual(["."]);
  expect(result[0]?.manifest.name).toBe("titan-workspace");
});

test.each(["normal", "duplicate"])("reads each declared workspace once: %s", async (mode) => {
  const result = await savedWorkspaceInventory(mode);
  expect(result.map(({ directory }) => directory).sort()).toEqual([
    ".",
    "packages/first",
    "packages/second",
  ]);
  expect(result.map(({ manifest }) => manifest.name).sort()).toEqual([
    "@titan/first",
    "@titan/second",
    "titan-workspace",
  ]);
});

test.each(["invalid-root", "invalid-child"])(
  "refuses malformed inventory manifests: %s",
  async (mode) => {
    await expect(savedWorkspaceInventory(mode)).rejects.toThrow();
  },
);

test.each([
  { mode: "duplicate", limits: { max_patterns: 1 } },
  { mode: "normal", limits: { max_workspaces: 2 } },
  { mode: "normal", limits: { manifest_bytes: 16 } },
  { mode: "normal", limits: { total_bytes: 90 } },
])("refuses inventory beyond configured budgets: $limits", async ({ mode, limits }) => {
  await expect(savedWorkspaceInventory(mode, limits)).rejects.toThrow();
});
