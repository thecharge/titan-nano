import { expect, test } from "bun:test";
import { dashboardDom } from "../../factories/dashboard-dom.ts";

test.each(["named", "json"])("keeps named and JSON authoring in sync: %s", async (mode) => {
  const result = await dashboardDom(mode);
  expect(JSON.parse(result.value).content.title).toBe("New private skill");
  expect(result.valid).toBe(true);
});
test.each(["invalid", "large", "invalid-field"])(
  "refuses an unsafe JSON preview: %s",
  async (mode) => {
    const result = await dashboardDom(mode);
    expect(result.preview).not.toContain("<script");
    expect(result.valid).toBe(false);
  },
);

test.each([
  "knowledge",
  "persona",
  "workflow",
  "component",
  "template",
  "script",
  "array",
  "toolbar",
])("keeps each native authoring control usable: %s", async (mode) => {
  const result = await dashboardDom(mode);
  expect(result.valid).toBe(true);
  expect(result.enhanced).toBe(true);
});
test.each(["array", "remove"])("keeps reference changes in the JSON record: %s", async (mode) => {
  const result = await dashboardDom(mode);
  expect(JSON.parse(result.value).content.dependencies.length).toBe(mode === "array" ? 1 : 0);
});
test.each(["live", "live-second"])(
  "closes the live reader when its page leaves: %s",
  async (mode) => {
    const result = await dashboardDom(mode);
    expect(result.live).toBeTruthy();
    expect(result.valid).toBe(true);
  },
);

test.each(["picker", "picker-second"])(
  "pins a saved item through the named picker: %s",
  async (mode) => {
    const result = await dashboardDom(mode);
    expect(JSON.parse(result.value).content.dependencies[0].revision).toBe(1);
    expect(result.selected).toContain("selected");
  },
);
test.each(["picker-denied", "live-denied"])("reports denied browser access: %s", async (mode) => {
  const result = await dashboardDom(mode);
  expect(`${result.selected} ${result.live}`).toMatch(/failed|access|denied|could not be loaded/i);
});
test.each(["live", "live-paused"])(
  "receives an actual saved change with display mode %s",
  async (mode) => {
    const result = await dashboardDom(mode);
    expect(Number(result.cursor)).toBeGreaterThan(0);
    expect(result.live).toMatch(/changes received|updated|paused/i);
  },
);
test.each(["live-retry", "compact", "diagram-initialize-failure"])(
  "keeps browser controls usable during %s",
  async (mode) => {
    const result = await dashboardDom(mode);
    expect(result.enhanced).toBe(true);
    expect(result.valid).toBe(true);
  },
);

test("releases a browser reader even when its close fails", async () => {
  const result = await dashboardDom("live-clean-close");
  expect(result.cancelled).toBe(true);
  expect(result.cursor).toBe("1");
});

test("updates sharing through its named reader control", async () => {
  const result = await dashboardDom("access");
  expect(JSON.parse(result.value).content.access.readers).toEqual([
    "00000000-0000-4000-8000-000000000001",
  ]);
});
test("reloads saved items only when the user requests it", async () => {
  expect((await dashboardDom("live-reload")).reloads).toBe(1);
});
