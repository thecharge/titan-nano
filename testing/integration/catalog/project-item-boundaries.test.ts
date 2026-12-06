import { expect, test } from "bun:test";
import { projectItemCreation } from "../../factories/project-item-creation.ts";
import { selectedProjectWrite } from "../../factories/project-item-writes.ts";

test.each(["source", "writer"])("updates an item through its selected %s scope", async (mode) => {
  expect(await selectedProjectWrite(mode)).toMatchObject({
    revision: 2,
    content: { title: "Changed through the selected write scope" },
  });
});

test.each([
  { mode: "reader", code: "ACCESS_DENIED" },
  { mode: "private", code: "NOT_FOUND" },
])("refuses item writes from a selected $mode scope", async ({ mode, code }) => {
  await expect(selectedProjectWrite(mode)).rejects.toMatchObject({ code });
});

test.each(["project", "private"])("creates an item in its selected %s space", async (mode) => {
  expect(await projectItemCreation(mode)).toMatchObject({ revision: 1 });
});

test.each(["foreign", "missing"])(
  "refuses an item outside its selected space: %s",
  async (mode) => {
    await expect(projectItemCreation(mode)).rejects.toMatchObject({ code: "ACCESS_DENIED" });
  },
);
