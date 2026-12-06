import { expect, test } from "bun:test";
import { signedProjectJourney } from "../../factories/project-accounts.ts";

const cases = [
  { transport: "api", role: "reader" },
  { transport: "api", role: "editor" },
  { transport: "mcp", role: "reader" },
  { transport: "mcp", role: "editor" },
  { transport: "sdk", role: "reader" },
  { transport: "sdk", role: "editor" },
];

test.each(cases)(
  "shares a project on one signed-in endpoint: $transport $role",
  async ({ transport, role }) => {
    const result = await signedProjectJourney(transport, role);
    expect(result.initialPrivate).toBe(true);
    expect(result.project).toBe(true);
    expect(result.people).toHaveLength(2);
    expect(result.people.some((person) => person.identityId === result.memberId)).toBe(true);
    expect(result.people.every((person) => Object.keys(person).length === 4)).toBe(true);
    expect(result.item).toMatchObject({ result: { id: result.itemId } });
    expect(result.released).toBe(true);
    expect(result.history).toEqual([2, 1]);
  },
);

test.each(cases)(
  "hides another user's work after project access ends: $transport $role",
  async ({ transport, role }) => {
    const result = await signedProjectJourney(transport, role);
    expect(result.outsiderPeopleDenied).toBe(true);
    expect(result.removedPeopleDenied).toBe(true);
    expect(result.outsiderProjects).toEqual([]);
    expect(result.revokedProjects).toEqual([]);
    expect(result.revokedItems).toEqual([]);
    expect(result.outsiderHistory).toEqual([]);
    expect(result.revokedEvents).toHaveLength(1);
    expect(result.revokedEvents).toMatchObject([
      { action: "projects.select", entryId: result.contextId, authorId: result.memberId },
    ]);
  },
);
