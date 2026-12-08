import { expect, test } from "bun:test";
import { SettingsDefaults } from "@titan/constants";
import { settingsStoreRead, storedSettingTypes } from "../../factories/settings-access.ts";

test.each(["owner", "peer-owner"])("reads settings through the store as %s", async (role) => {
  expect(await settingsStoreRead(role)).toMatchObject({ revision: 0, values: SettingsDefaults });
});

test.each(["editor", "reader"])("refuses settings reads through the store as %s", async (role) => {
  await expect(settingsStoreRead(role)).rejects.toMatchObject({ code: "ACCESS_DENIED" });
});

test("stores saved settings as jsonb objects and arrays, not encoded text", async () => {
  expect(await storedSettingTypes()).toEqual([{ stored: "object", changed: "array" }]);
});
