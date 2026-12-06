import { expect, test } from "bun:test";
import { projectClientJourney, separateHarnessProjects } from "../../factories/project-clients.ts";

test.each(["api", "mcp", "sdk"])(
  "authors projects through the shared %s registry",
  async (mode) => {
    const result = await projectClientJourney(mode);
    expect(result.replay).toBe(true);
    expect(result.changed).toBe(2);
    expect(result.read).toBe("Checked project");
    expect(result.list).toEqual([result.ownId]);
    expect(result.history).toEqual([2, 1]);
    expect(result.events).toMatchObject({
      result: {
        events: [
          { action: "projects.create", entryId: result.ownId },
          { action: "projects.update", entryId: result.ownId },
        ],
      },
    });
    expect(result.selected).toBe(true);
    expect(result.selection).toBe(true);
    expect(result.contexts).toEqual([result.contextId]);
    expect(result.released).toBe(true);
    expect(result.contextHistory).toEqual([2, 1]);
    expect(result.stream).toBe("projects.create");
  },
);

test.each([
  { clients: ["codex", "claude"] },
  { clients: ["opencode", "t3code"] },
  { clients: ["antigravity", "codex"] },
])("keeps configured harness project choices separate: $clients", async ({ clients }) => {
  expect(await separateHarnessProjects(clients)).toEqual({
    selected: true,
    private: true,
    separate: true,
  });
});
