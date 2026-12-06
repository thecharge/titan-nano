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
