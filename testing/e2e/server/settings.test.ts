import { afterAll, beforeAll, expect, test } from "bun:test";
import {
  SettingsChangeResultSchema,
  SettingsHistoryResultSchema,
  SettingsReadResultSchema,
} from "@titan/types";
import { admissionJourney, retainedAdmission } from "../../factories/admission.ts";
import { rejectedSettingsForm, settingsBrowser } from "../../factories/browser-process.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { activeStreamSettings } from "../../factories/hot-settings.ts";
import { api, serverFixture } from "../../factories/server.ts";
import {
  competingSettings,
  configuredPage,
  isolatedSettings,
  saveSettings,
  settingsCall,
  settingsDenied,
  settingsRestart,
  settingsStreamLimit,
  settingsToolHint,
} from "../../factories/settings.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
beforeAll(async () => {
  fixture = await serverFixture();
});
afterAll(async () => {
  await fixture.server.stop(true);
  await fixture.telemetry.shutdown();
  await fixture.database.close();
});

test.each(["api", "mcp", "sdk"])("discovers actual settings through %s", async (transport) => {
  const result = SettingsReadResultSchema.parse(
    await settingsCall(fixture, transport, "settings.read"),
  ).result;
  expect(result.controls.map((field) => field.key)).toEqual([
    "dashboardPageSize",
    "eventPollMs",
    "eventMaxStreams",
    "requestLimit",
    "requestWindowMs",
  ]);
  expect(result.integrations.map((profile) => profile.id)).toEqual([
    "github",
    "gitlab",
    "jira",
    "slack",
  ]);
  expect(result.integrations.every((profile) => profile.status === "not-implemented")).toBe(true);
  expect(result.scope).toBe("workspace");
});
test.each([7, 9])("previews and saves settings without losing retries: %s", async (pageSize) => {
  const state = SettingsReadResultSchema.parse(
    await settingsCall(fixture, "api", "settings.read"),
  ).result;
  const input = {
    expectedRevision: state.revision,
    values: { ...state.values, dashboardPageSize: pageSize },
  };
  const preview = SettingsChangeResultSchema.parse(
    await settingsCall(fixture, "mcp", "settings.preview", input),
  ).result;
  expect(preview.changed).toContain("dashboardPageSize");
  expect((await fixture.catalog.settings.read(fixture.identity)).revision).toBe(state.revision);
  const saved = await saveSettings(fixture, pageSize);
  expect(await settingsCall(fixture, "mcp", "settings.update", saved.input)).toEqual(saved.result);
  expect((await settingsRestart(fixture)).values.dashboardPageSize).toBe(pageSize);
  expect(
    SettingsHistoryResultSchema.parse(
      await settingsCall(fixture, "mcp", "settings.history", { limit: 1 }),
    ).result[0]?.authorId,
  ).toBe(fixture.identity.identityId);
});
test.each([11, 12])(
  "rejects stale changes and reused keys with changed content: %s",
  async (pageSize) => {
    const saved = await saveSettings(fixture, pageSize);
    expect(
      (
        await api(fixture.server.url, "settings.update", {
          ...saved.input,
          requestKey: crypto.randomUUID(),
        })
      ).status,
    ).toBe(409);
    expect(
      (
        await api(fixture.server.url, "settings.update", {
          ...saved.input,
          values: { ...saved.input.values, dashboardPageSize: pageSize + 1 },
        })
      ).status,
    ).toBe(409);
    expect((await fixture.catalog.settings.read(fixture.identity)).values.dashboardPageSize).toBe(
      pageSize,
    );
  },
);
test.each([
  { dashboardPageSize: 0 },
  { eventPollMs: 1 },
  { eventMaxStreams: 100 },
  { requestLimit: 0 },
  { requestLimit: 100001 },
  { requestWindowMs: 999 },
  { requestWindowMs: 60001 },
  { token: "never-store-a-secret" },
  { integrations: { github: { enabled: true } } },
])("rejects unsafe settings without saving: %j", async (values) => {
  const state = await fixture.catalog.settings.read(fixture.identity);
  const response = await api(fixture.server.url, "settings.update", {
    expectedRevision: state.revision,
    requestKey: crypto.randomUUID(),
    values: { ...state.values, ...values },
  });
  expect(response.status).toBe(400);
  expect((await fixture.catalog.settings.read(fixture.identity)).revision).toBe(state.revision);
});
test.each(["reader", "revoked"])("denies settings and dashboard access for %s", async (role) => {
  const state = await fixture.catalog.settings.read(fixture.identity);
  const input = {
    expectedRevision: state.revision,
    requestKey: crypto.randomUUID(),
    values: state.values,
  };
  expect(await settingsDenied(fixture, role, "settings.read")).toEqual({ status: 403, page: 403 });
  expect(await settingsDenied(fixture, role, "settings.history")).toEqual({
    status: 403,
    page: 403,
  });
  expect(await settingsDenied(fixture, role, "settings.update", input)).toEqual({
    status: 403,
    page: 403,
  });
  expect(
    await settingsDenied(fixture, role, "settings.preview", {
      expectedRevision: state.revision,
      values: state.values,
    }),
  ).toEqual({ status: 403, page: 403 });
});
test.each([{}, { dashboardPageSize: 10 }])(
  "rejects incomplete values rather than resetting other settings: %j",
  async (values) => {
    const state = await fixture.catalog.settings.read(fixture.identity);
    expect(
      (
        await api(fixture.server.url, "settings.update", {
          expectedRevision: state.revision,
          requestKey: crypto.randomUUID(),
          values,
        })
      ).status,
    ).toBe(400);
    expect((await fixture.catalog.settings.read(fixture.identity)).revision).toBe(state.revision);
  },
);
test.each([2, 3])("applies the real event stream limit: %s", async (maximum) => {
  const result = await settingsStreamLimit(fixture, maximum);
  expect(result.accepted).toEqual(Array(maximum).fill(200));
  expect(result.refused).toBe(503);
});
test.each([2, 3])("applies the real dashboard page size: %s", async (count) => {
  const result = await configuredPage(fixture, count);
  expect(result.status).toBe(200);
  expect(result.text.match(/class="row"/g)?.length).toBe(count);
  expect(result.text).toContain("Next page");
});
test.each(["settings_read", "settings_history"])(
  "registers read-only MCP metadata for %s",
  async (name) => {
    expect(await settingsToolHint(fixture, name)).toBe(true);
  },
);
test.each([16, 18])("admits one of two competing editors: %s", async (size) => {
  expect(await competingSettings(fixture, size)).toEqual([200, 409]);
});
test.each([17, 19])("keeps workspace settings separate: %s", async (size) => {
  const previous = await fixture.catalog.settings.read(fixture.identity);
  const result = await isolatedSettings(fixture, size);
  expect(result.current).toEqual(previous);
  expect(result.foreign[0]?.values.dashboardPageSize).toBe(size);
  expect(result.foreign[0]?.authorId).not.toBe(fixture.identity.identityId);
});
test.each([false, true])(
  "previews and saves through the browser, narrow=%s",
  async (narrow) => {
    const result = await settingsBrowser(fixture.server.url, narrow);
    expect(result.before.result.values.dashboardPageSize).toBe(result.initial);
    expect(result.after.result.values.dashboardPageSize).toBe(result.desired);
    expect(result.before.result.values.requestLimit).toBe(result.initialRequestLimit);
    expect(result.before.result.values.requestWindowMs).toBe(result.initialRequestWindow);
    expect(result.after.result.values.requestLimit).toBe(result.desiredRequestLimit);
    expect(result.after.result.values.requestWindowMs).toBe(result.desiredRequestWindow);
    expect(String(result.before.result.values.catalogWritesEnabled)).toBe(result.initialFeature);
    expect(String(result.after.result.values.catalogWritesEnabled)).toBe(result.desiredFeature);
    expect(result.preview).toContain("No settings have changed");
    expect(result.text).toContain("adapters are not implemented");
    expect(result.errors).toEqual([]);
    expect(result.overflow).toBe(false);
    expect(result.visibleFields).toBe(1);
  },
  20000,
);
test("generates the settings guide from the complete local journey", async () => {
  const desktop = await settingsBrowser(fixture.server.url, false);
  const phone = await settingsBrowser(fixture.server.url, true);
  expect(desktop.after.result.values.dashboardPageSize).toBe(desktop.desired);
  expect(phone.after.result.values.dashboardPageSize).toBe(phone.desired);
  expect(desktop.before.result.values.dashboardPageSize).toBe(desktop.initial);
  expect(phone.before.result.values.dashboardPageSize).toBe(phone.initial);
  expect((await rejectedSettingsForm(fixture.server.url, "stale")).status).toBe(409);
  expect((await rejectedSettingsForm(fixture.server.url, "foreign")).status).toBe(403);
  expect(desktop.errors).toEqual([]);
  expect(phone.errors).toEqual([]);
  expect(phone.overflow).toBe(false);
  expect((await settingsRestart(fixture)).values.dashboardPageSize).toBe(10);
  const live = await activeStreamSettings("sdk");
  expect(live.next).toContain(": keepalive");
  expect(live.elapsed).toBeLessThan(2500);
  expect(live.current.values.eventPollMs).toBe(250);
  expect((await admissionJourney("mcp")).calls).toEqual(["ok", "ok", "REQUEST_LIMIT"]);
  expect(await retainedAdmission("api")).toBe("REQUEST_LIMIT");
  await stageGuide("workspace-settings", [
    "The SDK changed the interval on an open event stream without reconnecting or restarting Titan.",
    "The browser edited request limits and window lengths without a restart. MCP calls shared the checked PostgreSQL count, which survived server replacement.",
    "The browser checked preview, save, search, history, and both screen widths.",
    "An outdated form and a request from another origin were refused.",
    "A new server read the same saved workspace settings from PostgreSQL.",
    "The screenshots come from the checked local browser journey.",
    "Provider adapters, complete configuration coverage, and formal proofs remain pending.",
  ]);
}, 30000);
test.each([
  { mode: "stale", status: 409 },
  { mode: "foreign", status: 403 },
])(
  "rejects unsafe browser submissions: $mode",
  async ({ mode, status }) => {
    const result = await rejectedSettingsForm(fixture.server.url, mode);
    expect(result.status).toBe(status);
    expect(result.text).not.toContain('"values"');
  },
  20000,
);
