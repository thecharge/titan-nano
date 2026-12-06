import { expect, test } from "bun:test";
import { projectPeopleJourney } from "../../factories/project-people.ts";

test.each(["list", "search"])("reads only shared project names: %s", async (mode) => {
  const result = await projectPeopleJourney(mode);
  expect(result.first).toHaveLength(mode === "search" ? 1 : 2);
  expect(result.first.find((person) => person.identityId === result.reader)).toEqual({
    identityId: result.reader,
    name: "Named project reader",
    role: "reader",
    active: true,
  });
  expect(result.first.some((person) => person.identityId === result.outsider)).toBe(false);
  expect(result.first.every((person) => Object.keys(person).length === 4)).toBe(true);
});

test.each(["outsider", "removed", "revoked"])("refuses project names for %s", async (mode) => {
  await expect(projectPeopleJourney(mode)).rejects.toMatchObject({
    code: mode === "revoked" ? "ACCESS_DENIED" : "NOT_FOUND",
  });
});

test.each(["page", "search"])("keeps project name results bounded: %s", async (mode) => {
  const result = await projectPeopleJourney(mode);
  expect(result.first).toHaveLength(1);
  expect(result.next).toHaveLength(mode === "page" ? 1 : 0);
  expect(result.next.map((person) => person.identityId)).not.toContain(result.first[0]?.identityId);
});

test.each(["invalid-id", "invalid-limit"])(
  "refuses an invalid project names query: %s",
  async (mode) => {
    await expect(projectPeopleJourney(mode)).rejects.toMatchObject({ name: "ZodError" });
  },
);
