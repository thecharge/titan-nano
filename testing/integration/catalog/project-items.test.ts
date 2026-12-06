import { expect, test } from "bun:test";
import {
  crossProjectItem,
  knowledgeProjectJourney,
  projectItemCases,
  projectItemJourney,
  projectWriterJourney,
  removedProjectShare,
} from "../../factories/project-items.ts";

test.each(projectItemCases)("keeps project access current for $kind", async (content) => {
  expect(await projectItemJourney(content)).toEqual({
    memberHidden: true,
    privateHidden: true,
    oldHidden: true,
    revoked: true,
    visible: true,
    events: ["catalog.update"],
    list: [],
    revokedEvents: [],
    released: true,
  });
});

test.each(["implicit", "explicit"])(
  "keeps a knowledge note in its own project: %s",
  async (mode) => {
    expect(await knowledgeProjectJourney(mode)).toMatchObject({
      revision: 1,
      content: { scope: "project" },
    });
  },
);

test.each(["null", "other"])("refuses mismatched knowledge project access: %s", async (mode) => {
  await expect(knowledgeProjectJourney(mode)).rejects.toMatchObject({ code: "ACCESS_DENIED" });
});

test.each([
  { source: "private", write: false },
  { source: "project", write: false },
  { source: "private", write: true },
  { source: "project", write: true },
])(
  "shares $source items through an explicit project grant, write=$write",
  async ({ source, write }) => {
    expect(await crossProjectItem(source, write)).toEqual({
      selected: true,
      revision: write ? 2 : 1,
      retained: true,
      privateHidden: true,
    });
  },
);

test.each(["owner", "editor"])(
  "allows an active %s to use an item project write grant",
  async (role) => {
    expect(await projectWriterJourney(role)).toMatchObject({
      revision: 2,
      content: { title: "Changed through the project grant" },
    });
  },
);

test.each([
  { role: "reader", code: "ACCESS_DENIED" },
  { role: "removed", code: "NOT_FOUND" },
])("refuses project writes for $role", async ({ role, code }) => {
  await expect(projectWriterJourney(role)).rejects.toMatchObject({ code });
});

test.each(["private", "project"])(
  "removes old item access after a $source project share is removed: %s",
  async (source) => {
    expect(await removedProjectShare(source)).toEqual({
      visible: true,
      currentHidden: true,
      historyHidden: true,
    });
  },
);
