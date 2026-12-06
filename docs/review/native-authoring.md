# Write scripts and message templates

Save scripts and templates in the same catalog as skills, knowledge, personas, and workflows. Use the dashboard, API, MCP, or SDK. Each edit creates a saved version.

## Write a script

Open Scripts in the dashboard. Enter a title, instructions, language, and source. Create a draft. Open the saved item, edit it, and save a new version. The preview highlights common languages.

Missing compilers do not prevent saving drafts. Saving and previewing source do not execute it. Script execution remains unfinished.

![Script source on a narrow screen](./images/authoring-script-320.png)

## Write a template

Open Templates. Choose Markdown, Slack, Jira, email, CSV, PSV, or TSV output. PSV uses vertical bars between fields. TSV uses tabs.

Write placeholders such as `{{status}}`. Add each placeholder name to the field list. Choose string, number, or boolean for its type. Expressions and undeclared names are refused.

Save the draft. The render form asks for values for that saved version. Missing, unknown, or wrong field types return a list of problems without partial output.

![Template output on a wide screen](./images/authoring-template-1440.png)

## Render through the SDK

Use the item ID and a fixed saved version. Later edits do not change output from that version.

```typescript
import { TitanClient } from "@titan/sdk";

const titan = new TitanClient({ origin: "http://127.0.0.1:7734" });
const draft = await titan.call("catalog.create", {
  requestKey: crypto.randomUUID(),
  content: {
    kind: "template",
    schemaVersion: 1,
    title: "Build update",
    format: "markdown",
    body: "Work is {{status}}.",
    fields: [{ key: "status", type: "string" }],
  },
});
const output = await titan.call("templates.render", {
  id: draft.result.id,
  revision: draft.result.revision,
  values: { status: "done" },
});
console.log(output.result.text);
```

The MCP tool is `templates_render`. It takes the same fields. The API operation is `templates.render`.

```mermaid
flowchart LR
  Draft[Write a template] --> Save[Save a version]
  Save --> Fields[Provide typed values]
  Fields --> Check[Check fields and access]
  Check --> Output[Return text and preview]
```

## Understand output rules

Rendering returns text. It sends no message and executes no code. Markdown and Jira values escape markup characters. Slack values escape angle brackets and ampersands to prevent mentions. Email values stay plain text.

For CSV, PSV, and TSV, use a placeholder for a complete field. Values with separators, quotes, or new lines are quoted. Quotes inside those fields are doubled. Titan does not check the whole table structure.

A template has at most 64 fields. Each string value has at most 16,384 characters. Rendered output has a limit of 1 MiB. Values are substituted once. Inserted placeholders are not rendered again.

Current access rules apply even when rendering an older version. Workflow binding and script execution remain unfinished.

## Test results

Producer: `native-authoring`.

Eleven script languages passed draft creation, saved reads, edits, history, search, archive, and stream checks. Seven template formats passed pinned rendering through the SDK and MCP. Invalid fields and oversized output were refused. Current access rules applied to saved versions. Script and template forms passed at 320 and 1440 CSS pixels without measured accessibility violations, overflow, or external requests. The browser displayed script highlighting and refused script execution in rendered template values. Script execution and workflow template binding remain unfinished.

Runtime: Bun 1.4.5.

Input SHA-256: `f54ede2c3e02b24c30c2e5e9ec5ec80bdb6ceb4de63151cb567b0b71b15dd35e`.

This output remains staged. The complete documentation gate has not passed.
