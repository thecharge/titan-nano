import { ScriptDefinitionSchema, TemplateDefinitionSchema } from "@titan/types";

export const scriptLanguages = [
  "shell",
  "powershell",
  "sql",
  "rust",
  "python",
  "typescript",
  "c",
  "c++",
  "js",
  "mjs",
  "not-installed-language",
];
export const templateFormats = ["markdown", "slack", "jira", "email", "csv", "psv", "tsv"];
export function scriptContent(language = "typescript") {
  return ScriptDefinitionSchema.parse({
    kind: "script",
    schemaVersion: 1,
    title: `Fixture ${language}`,
    instructions: "Read the source before execution.",
    language,
    code: "console.log('fixture');",
  });
}
export function templateContent(format = "markdown") {
  return TemplateDefinitionSchema.parse({
    kind: "template",
    schemaVersion: 1,
    title: `Fixture ${format}`,
    format,
    body: "Status: {{status}} / {{count}} / {{ready}}",
    fields: [
      { key: "status", type: "string" },
      { key: "count", type: "number" },
      { key: "ready", type: "boolean" },
    ],
  });
}
export const templateValues = { status: "done", count: 2, ready: true };
export const fieldErrors = [
  { values: {}, missing: ["status", "count", "ready"], unknown: [], invalid: [] },
  { values: { status: "done" }, missing: ["count", "ready"], unknown: [], invalid: [] },
  { values: { ...templateValues, extra: "wrong" }, missing: [], unknown: ["extra"], invalid: [] },
  { values: { ...templateValues, count: "two" }, missing: [], unknown: [], invalid: ["count"] },
  { values: { ...templateValues, ready: "true" }, missing: [], unknown: [], invalid: ["ready"] },
];
export const invalidAuthoring = [
  { ...templateContent(), body: "{{missing}}" },
  { ...templateContent(), body: "{{process.env}}" },
  { ...templateContent(), body: "{{status" },
  {
    ...templateContent(),
    fields: [
      { key: "status", type: "string" },
      { key: "status", type: "string" },
    ],
  },
  { ...templateContent(), fields: [{ key: "status", type: "object" }] },
  { ...scriptContent(), language: "" },
  { ...scriptContent(), code: "" },
  { ...scriptContent(), schemaVersion: 2 },
];
export const escapingCases = [
  {
    format: "markdown",
    value: "<script>alert(1)</script>",
    expected: "&lt;script&gt;alert\\(1\\)&lt;/script&gt;",
  },
  { format: "jira", value: "[run](javascript:alert)", expected: "\\[run\\]\\(javascript:alert\\)" },
  { format: "slack", value: "<!channel> & <@U1>", expected: "&lt;!channel&gt; &amp; &lt;@U1&gt;" },
  { format: "email", value: "<b>Plain email text</b>", expected: "<b>Plain email text</b>" },
  { format: "csv", value: 'a,"b"', expected: '"a,""b"""' },
  { format: "psv", value: "a|b", expected: '"a|b"' },
  { format: "tsv", value: "a\tb", expected: '"a\tb"' },
  { format: "csv", value: "a\nb", expected: '"a\nb"' },
  { format: "csv", value: "plain", expected: "plain" },
];
