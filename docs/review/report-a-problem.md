# Report a problem or request a feature

Open **About Titan** in the dashboard. Select a bug, feature request, or security concern. Enter a short title, details, operating system, and harness. Select **Prepare report**. Titan masks common sensitive values and shows a draft.

Read every field before you select **Review on GitHub**. The link opens a GitHub form in a new tab. You must review and submit that form yourself. Titan does not publish the report or attach files, logs, settings, or knowledge.

The mask covers common credentials, addresses, URLs, and local paths. It cannot find every secret. Remove private names, source text, customer data, and details that identify private work. Treat the draft as untrusted until you review it.

## Use the MCP tool

Ask your harness to call `support_prepare`. For example:

```json
{
  "kind": "bug",
  "title": "Workflow page stays empty",
  "details": "The page stays empty after I select a saved workflow.",
  "platform": "macos",
  "harness": "Codex"
}
```

The response contains the masked title, body, GitHub form URL, mask count, and warning. Its `published` field is always `false`. A prepared draft is not an open issue.

## Use the API or SDK

Call the API on your own Titan address. This example uses the default local port. It sends the report to Titan only.

```sh
curl -X POST http://127.0.0.1:7733/api/v1/support.prepare \
  -H 'Content-Type: application/json' \
  -d '{"kind":"feature","title":"Add a saved filter","details":"Let me save a catalog filter.","platform":"linux","harness":"Codex"}'
```

Use the same fields with the TypeScript SDK:

```typescript
const report = await client.call("support.prepare", {
  kind: "feature",
  title: "Add a saved filter",
  details: "Let me save a catalog filter.",
  platform: "linux",
  harness: "Codex",
});
```

```mermaid
flowchart LR
  A[Enter report] --> B[Mask common sensitive values]
  B --> C[Review draft in Titan]
  C --> D[Open GitHub form]
  D --> E[Review and submit yourself]
```

## Report a security problem

Select **Security concern** or use `kind: "security"`. Titan returns only the private reporting link. It places no title or report text in that link. Do not post security details in a public issue. If private reporting is unavailable, follow the repository's security policy to arrange private contact.

## Dashboard examples

![Report preview on a wide screen](./images/report-a-problem-1440.png)

![Report preview on a narrow screen](./images/report-a-problem-320.png)

## Test results

Producer: `report-a-problem`.

The scenario checked the same report draft through HTTP, MCP, and the SDK. Sensitive test values were masked. Security reports returned no report text. The browser checked the form at 320 and 1440 CSS pixels with no page errors, horizontal overflow, or measured accessibility violations. No GitHub issue was created. Private reporting availability was not checked.

Runtime: Bun 1.4.5.

Input SHA-256: `74fee66a6c2e53823e306b3e89227aab659645e3abdbe5f8ec1e15aa9118e562`.

This output remains staged. The complete documentation gate has not passed.
