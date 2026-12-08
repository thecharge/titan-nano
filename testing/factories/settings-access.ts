import { SettingsDefaults } from "@titan/constants";
import { newPerson, withPeople } from "./people.ts";

export async function settingsStoreRead(role: string) {
  return withPeople(async (catalog, owner) => {
    if (role === "owner") return catalog.settings.read(owner);
    const person = await catalog.people.update(
      owner,
      newPerson(role === "peer-owner" ? "owner" : role),
    );
    return catalog.settings.read({ ...owner, identityId: person.identityId });
  });
}

export async function storedSettingTypes() {
  return withPeople(async (catalog, owner, database) => {
    await catalog.settings.update(owner, {
      expectedRevision: 0,
      requestKey: crypto.randomUUID(),
      values: { ...SettingsDefaults, dashboardPageSize: 25 },
    });
    return database.unsafe(
      "SELECT jsonb_typeof(values) AS stored, jsonb_typeof(changed) AS changed FROM titan_settings_revision",
    );
  });
}
