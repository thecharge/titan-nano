# Private catalog items

Titan keeps new knowledge, skills, personas, workflows, scripts, templates, and components private to their first author. A workspace role does not grant access to another person's item.

To share an item for reading, add user IDs to `content.access.readers` in a new version. To allow edits and archives, add user IDs to `content.access.writers`. A writer also needs a current workspace role that permits writes. Only the first author can change sharing or move an item to another project. Editing shared knowledge keeps its first owner.

The current version and the requested version must both grant reading or writing access. Sharing a new version does not expose private older versions. Removing both grants also blocks shared older versions and event history. Removing a writer blocks earlier write requests, even when that user stays a reader. A repeated request must pass the current access checks.

```json
{
  "access": {
    "projectId": "10000000-0000-4000-8000-000000000003",
    "readers": ["10000000-0000-4000-8000-000000000004"],
    "writers": ["10000000-0000-4000-8000-000000000005"]
  }
}
```

A project ID groups items for searches. Use `projectId` with `catalog.list`. Project membership and access grants for whole projects are not built yet. An item needs an explicit grant even when project IDs match. This prevents a project tag from granting access by itself.

```mermaid
flowchart TD
  Request[Read item] --> Member{Current workspace member?}
  Member -->|No| Deny[Hide item]
  Member -->|Yes| Author{First author?}
  Author -->|Yes| Read[Read item]
  Author -->|No| Both{Reader or writer in both versions?}
  Both -->|Yes| Read
  Both -->|No| Deny
```

## Use the dashboard

Open Your workspace and enter a Project ID to filter the list. New drafts start in that project. Leave readers and writers empty to keep a draft private. Enter one user ID per line in each field to share the new version. The project ID does not grant access to anyone.

A writer can select a shared item and save a new version. Changes to its readers, writers, or project are refused unless that writer is also the first author. The dashboard applies the same checks as HTTP, MCP, SDK, and event requests.

Select **Reuse my exact copy if it exists** before saving to use exact deduplication.

![Private catalog controls](./images/private-catalog.png)

## Reuse an exact copy

Set `deduplicate` to `true` when you call `catalog.create`. Titan returns your existing active item when its full content matches. The check includes the project ID, readers, and writers. It does not merge text or grant access. Without this option, Titan creates a separate item. A retry with the same request key returns the saved result after checking current access.

```typescript
const created = await client.call("catalog.create", {
  requestKey: "review-skill-import-1",
  deduplicate: true,
  content: {
    kind: "skill",
    title: "Review",
    instructions: "Read the test results.",
    dependencies: []
  }
});
```

An exact match owned by another user is not reused or disclosed. Merge review, failed-job recovery, and workflow execution limits remain unfinished.

## Test results

Producer: `private-catalog-items`.

Knowledge, skills, personas, workflows, scripts, templates, and components kept unshared versions private. Current writers edited all seven types through HTTP, MCP, and SDK. Their first author and knowledge owner stayed unchanged. Writer edits, archives, repeated requests, and removed grants passed current-role checks. A reader could not replay an earlier write. Wide and narrow dashboard journeys edited another author's shared item. Sharing and project changes by writers were refused. HTTP, MCP, SDK, history, and event checks passed with two identities. Exact deduplication reused one record and one event. Different project tags stayed separate. These tests used two local sessions and real PostgreSQL. They did not qualify remote authentication or project membership.

Runtime: Bun 1.4.5.

Input SHA-256: `945242a921ddcbdb78b6884246f68f49439572d671c8fb3e52c42024cc4456bf`.

This output remains staged. The complete documentation gate has not passed.
