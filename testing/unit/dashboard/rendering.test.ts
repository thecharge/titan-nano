import { expect, test } from "bun:test";
import {
  dashboardFields,
  dashboardMarkdown,
  dashboardNewRow,
  dashboardPreview,
  highlightDashboard,
  settingHelp,
  settingLabel,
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
  expect(preview).toContain("Titan does not execute scripts on this host.");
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
