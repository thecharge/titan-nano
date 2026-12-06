import { expect, test } from "bun:test";
import { projectsBrowser } from "../../factories/browser-process.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { newPerson } from "../../factories/people.ts";
import { withPeopleServer } from "../../factories/people-server.ts";
import { projectClientJourney } from "../../factories/project-clients.ts";
import {
  contextActivityPage,
  projectPagingPage,
  unavailableProjectPage,
} from "../../factories/project-dashboard-checks.ts";
import {
  projectReadOnlyPage,
  refusedProjectForm,
  removeProjectMember,
} from "../../factories/project-forms.ts";
import { projectPeoplePage } from "../../factories/project-people-page.ts";

let browsers = 0;

test.each([false, true])(
  "authors and selects a project in the dashboard: narrow=%s",
  async (narrow) => {
    await withPeopleServer(async (catalog, owner, base) => {
      const peer = await catalog.people.update(owner, {
        ...newPerson("editor"),
        name: "Named project reviewer",
      });
      const result = await projectsBrowser(base, narrow, peer.identityId);
      expect(result.errors).toEqual([]);
      expect(result.violations).toEqual([]);
      expect(result.overflow).toBe(false);
      expect(result.selected).toContain("Checked review project");
      expect(result.connectionsChecked).toBe(true);
      expect(result.namedMember).toBe(1);
      expect(result.memberList).toContain("Named project reviewer");
      expect(result.hidden).toContain("NOT_FOUND");
      const project = await catalog.projects.read(owner, { id: result.projectId });
      expect(project).toMatchObject({
        name: "Checked review project",
        revision: 2,
        members: [
          { identityId: owner.identityId, role: "owner" },
          { identityId: peer.identityId, role: "editor" },
        ],
      });

      const identity = { ...owner, contextId: result.contextId };
      const selection = await catalog.projectContexts.selection(identity);
      expect(selection.projectId).toBeNull();
      await catalog.projectContexts.select(identity, {
        requestKey: "inspect",
        expectedRevision: selection.revision,
        projectId: project.id,
      });
      expect(await catalog.get(identity, { id: result.itemId })).toMatchObject({
        content: { title: "Project skill from the dashboard", access: { projectId: project.id } },
      });
      browsers++;
    });
  },
  20000,
);

test.each([
  { mode: "role", status: 400 },
  { mode: "duplicate", status: 400 },
  { mode: "foreign", status: 403 },
  { mode: "origin", status: 403 },
  { mode: "missing-id", status: 400 },
  { mode: "missing-role", status: 400 },
])("refuses an unsafe project form: $mode", async ({ mode, status }) => {
  expect(await refusedProjectForm(mode)).toEqual({ status, unchanged: true });
});

test.each(["remove", "empty"])("removes a project member through a form: %s", async (mode) => {
  const result = await removeProjectMember(mode);
  expect(result).toEqual({
    status: 303,
    revision: 3,
    owner: result.owner,
    members: [{ identityId: result.owner, role: "owner" }],
  });
});

test.each([
  { mode: "unavailable", status: 503 },
  { mode: "error", status: 500 },
])(
  "reports an unavailable project name without hiding the failure: $mode",
  async ({ mode, status }) => {
    expect(await unavailableProjectPage(mode)).toEqual({ status, leaked: false });
  },
);

test.each(["reader", "editor"])("shows project controls allowed for a global %s", async (role) => {
  expect(await projectReadOnlyPage(role)).toEqual({
    status: 200,
    editor: false,
    create: role === "editor",
    history: true,
    local: true,
  });
});

test.each(["api", "mcp", "sdk"])("checks project guide client coverage: %s", async (mode) => {
  const result = await projectClientJourney(mode);
  expect(result.selected && result.selection && result.released).toBe(true);
  expect(result.stream).toBe("projects.create");
});

test.each([
  { mode: "page", count: 10, next: true, nextCount: 3, search: "" },
  { mode: "search", count: 1, next: false, nextCount: 0, search: "Project person 11" },
])("finds a page of project members: $mode", async ({ mode, ...expected }) => {
  const { names, ...result } = await projectPeoplePage(mode);
  expect(result).toEqual({ status: 200, ...expected });
  expect(names).toContain("Project person");
});

test.each(["invalid-after", "long-search"])("refuses an invalid member page: %s", async (mode) => {
  expect(await projectPeoplePage(mode)).toMatchObject({ status: 400, count: 0, next: false });
});

test("stages the checked project guide", async () => {
  expect(browsers).toBe(2);
  await stageGuide("project-spaces", [
    "Desktop and narrow dashboard journeys created a project, edited members, selected it, and saved a skill.",
    "Both journeys refused the project skill after switching to private space. Selected pages had no reported axe findings or horizontal overflow.",
    "API, MCP, and source SDK journeys checked project changes, history, connection selection, release, and saved event streams.",
    "Both browser journeys changed, closed, reopened, and inspected their saved connection. Separate form tests checked other owned connections, paging, and refused edits.",
    "This guide does not establish full access conformance, installed SDK acceptance, federation, or the complete development workflow.",
  ]);
}, 20000);

test.each(["own", "other"])(
  "keeps activity inside its selected harness context: %s",
  async (mode) => {
    expect(await contextActivityPage(mode)).toEqual({ status: 200, visible: mode === "own" });
  },
);
test.each([
  { mode: "paging", next: true, retained: true, removed: false, closed: false },
  { mode: "removed", next: false, retained: false, removed: true, closed: false },
  { mode: "closed", next: false, retained: false, removed: false, closed: true },
])("renders project paging and changed access: $mode", async ({ mode, ...expected }) => {
  expect(await projectPagingPage(mode)).toEqual({ status: 200, ...expected });
});
