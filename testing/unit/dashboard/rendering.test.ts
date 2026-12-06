import { expect, test } from "bun:test";
import {
  adaptersPage,
  automationRunCard,
  campaignActions,
  dashboardArrayRows,
  dashboardArrayValue,
  dashboardDatalistOption,
  dashboardFields,
  dashboardLiveTelemetry,
  dashboardMarkdown,
  dashboardNewRow,
  dashboardPreview,
  highlightDashboard,
  settingHelp,
  settingLabel,
  specActions,
  specBacklogCard,
} from "@titan/messages";

test.each([
  { source: "<Note>Read the **latest** results.</Note>", expected: 'role="note"' },
  { source: "<Callout>Check the version.</Callout>", expected: 'role="note"' },
  { source: "# Read the skill\n\n**Inspect** the results.", expected: "<strong>Inspect</strong>" },
  { source: "```typescript\nconst revision = 1;\n```", expected: 'class="hljs-keyword"' },
  { source: "```mermaid\nflowchart TD\n A --> B\n```", expected: 'class="mermaid"' },
  {
    source: "![Catalog](/dashboard-images/dashboard-skill.png)",
    expected: '<img src="/dashboard-images/dashboard-skill.png"',
  },
])("renders documented content: $expected", ({ source, expected }) => {
  expect(dashboardMarkdown(source)).toContain(expected);
});

test.each([
  { source: "<script>window.__titan_xss=1</script>", forbidden: "<script>" },
  { source: "<img src=x onerror=alert(1)>", forbidden: "<img" },
  { source: "[Open](javascript:alert%281%29)", forbidden: 'href="javascript:' },
  { source: "[Open](data:text/html,test)", forbidden: 'href="data:' },
  { source: "![Private](https://other.invalid/private.png)", forbidden: "<img" },
  { source: "![Private](/dashboard-images/../../private.png)", forbidden: "<img" },
])("refuses active content: $forbidden", ({ source, forbidden }) => {
  expect(dashboardMarkdown(source)).not.toContain(forbidden);
});

test.each(['{"revision":1}', '{"active":false}'])("highlights JSON: %s", (source) => {
  const rendered = highlightDashboard(source, "json");
  expect(rendered).toContain('class="hljs-attr"');
  expect(rendered).toContain('class="hljs-');
});

test.each(["<script>", '<img onerror="test">'])("escapes unknown code languages: %s", (source) => {
  expect(highlightDashboard(source, "unknown")).not.toContain(source);
  expect(highlightDashboard(source, "unknown")).toContain("&lt;");
});

test.each(["first", "second"])("keeps workflow edges and execution boundary: %s", (key) => {
  const preview = dashboardPreview(
    JSON.stringify({
      kind: "workflow",
      title: "Review",
      steps: [
        { key, skill: { id: "skill", revision: 1 }, persona: null, after: [] },
        { key: "review", skill: { id: "skill", revision: 1 }, persona: null, after: [key] },
      ],
    }),
  );
  expect(preview).toContain("n0 --&gt; n1");
  expect(preview).toContain("Start a run in Workflow runs to execute automated steps");
});

test.each(["api", "mcp-http"])(
  "renders component drafts with their execution limits: %s",
  (type) => {
    const preview = dashboardPreview(
      JSON.stringify({
        kind: "component",
        title: "Example",
        instructions: "Read the contract.",
        connection: { type },
        routes: [],
      }),
    );
    expect(preview).toContain("Draft configuration");
    expect(preview).toContain(
      "Routing, execution, secret resolution, and live connection checks are not ready.",
    );
  },
);
test.each(["<img src=x onerror=alert(1)>", "<script>alert(1)</script>"])(
  "escapes untrusted component previews: %s",
  (source) => {
    const preview = dashboardPreview(
      JSON.stringify({
        kind: "component",
        title: source,
        instructions: source,
        connection: { type: source },
        routes: [source],
      }),
    );
    expect(preview).not.toContain(source);
    expect(preview).toContain("&lt;");
  },
);

test.each([
  { source: "Before\n\n---\n\nAfter", expected: "<hr>" },
  { source: "Before  \nAfter", expected: "<br>" },
])("renders document separators without dropping text: %j", ({ source, expected }) => {
  const rendered = dashboardMarkdown(source);
  expect(rendered).toContain(expected);
  expect(rendered).toContain("Before");
  expect(rendered).toContain("After");
});
test.each(["settings", "extra"])("keeps structured draft values escaped: %s", (field) => {
  const rendered = dashboardFields(JSON.stringify({ content: { [field]: { value: "<script>" } } }));
  expect(rendered).toContain('data-value-type="json"');
  expect(rendered).not.toContain("<script>");
});
test.each(["dependencies", "skills"])("creates a blank saved reference for %s", (field) => {
  expect(JSON.parse(dashboardNewRow(field))).toEqual({ id: "", revision: 1 });
});

test.each(["first", "second"])("keeps reference text when rendering saved notes: %s", (label) => {
  const rendered = dashboardMarkdown(`[${label}][source]\n\n[source]: https://example.com`);
  expect(rendered).toContain(label);
  expect(rendered).not.toContain("[source]:");
});
test.each(["first", "second"])("creates a blank step with no persona: %s", () => {
  expect(JSON.parse(dashboardNewRow("steps"))).toEqual({
    key: "step",
    skill: { id: "", revision: 1 },
    persona: null,
    after: [],
  });
});

test.each(["futureControl", "pluginControl"])("keeps unknown setting names visible: %s", (key) => {
  expect(settingLabel(key)).toBe(key);
  expect(settingHelp(key)).toBe(key);
});

test("renders and parses all four workflow step kinds with input mapping", () => {
  const html = dashboardArrayRows(
    "steps",
    JSON.stringify([
      {
        key: "api_step",
        stepKind: "component",
        component: { id: "comp-1", revision: 2 },
        route: "issues",
        inputMapping: { repo: "{{steps.prev.output}}" },
        after: ["prev"],
      },
      {
        key: "script_step",
        stepKind: "script",
        script: { id: "scr-1", revision: 1 },
        after: ["api_step"],
      },
      {
        key: "tpl_step",
        stepKind: "template",
        template: { id: "tpl-1", revision: 3 },
        after: ["script_step"],
      },
    ]),
  );
  expect(html).toContain('data-step-section="component"');
  expect(html).toContain('data-step-section="script"');
  expect(html).toContain('data-step-section="template"');
  expect(html).toContain("repo={{steps.prev.output}}");
  const parsed = dashboardArrayValue("steps", [
    {
      key: "api_step",
      stepKind: "component",
      componentId: "comp-1",
      componentRevision: "2",
      route: "issues",
      inputMapping: "repo={{steps.prev.output}}\ninvalid line",
      after: "prev",
    },
    {
      key: "script_step",
      stepKind: "script",
      scriptId: "scr-1",
      scriptRevision: "1",
      after: "api_step",
    },
    {
      key: "tpl_step",
      stepKind: "template",
      templateId: "tpl-1",
      templateRevision: "3",
      after: "script_step",
    },
  ]);
  expect(parsed).toEqual([
    {
      key: "api_step",
      stepKind: "component",
      component: { id: "comp-1", revision: 2 },
      route: "issues",
      inputMapping: { repo: "{{steps.prev.output}}" },
      after: ["prev"],
    },
    {
      key: "script_step",
      stepKind: "script",
      script: { id: "scr-1", revision: 1 },
      after: ["api_step"],
    },
    {
      key: "tpl_step",
      stepKind: "template",
      template: { id: "tpl-1", revision: 3 },
      after: ["script_step"],
    },
  ]);
});

test("renders live telemetry, datalist options, campaign actions, and spec actions", () => {
  expect(dashboardLiveTelemetry(202, 200, 14, "2026-12-06T12:00:00Z", 0)).toContain("202");
  expect(dashboardDatalistOption("id-1", "GitHub Adapter")).toContain("GitHub Adapter");
  expect(campaignActions("c-1", "draft", 1)).toContain("Approve brief");
  expect(campaignActions("c-1", "active", 2)).toContain("Apply control");
  expect(specActions("s-1", "draft", 1, "")).toContain("Approve specification");
  expect(
    specActions("s-1", "approved", 2, specBacklogCard("s-1", "b-1", "Ship", "queued", 1, 1)),
  ).toContain("Dispatch work");
  expect(specBacklogCard("s-1", "b-1", "Ship", "running", 1, 2)).toContain("Mark done");
  expect(specBacklogCard("s-1", "b-1", "Ship", "blocked", 1, 2)).toContain("tag-failed");
  expect(specBacklogCard("s-1", "b-1", "Ship", "done", 1, 3)).not.toContain("<form");
  expect(adaptersPage("", "")).toContain("No provider adapters registered yet.");
  expect(automationRunCard("run-1", "failed", "manual", 1, null, "Timed out")).toContain(
    "Timed out",
  );
  expect(automationRunCard("run-2", "queued", "manual", 0, null, null)).toContain("tag-revising");
  expect(automationRunCard("run-3", "completed", "manual", 1, '{"ok":true}', null)).toContain(
    "tag-accepted",
  );
});
