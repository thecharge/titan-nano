# Private catalog items

Titan keeps new knowledge, skills, personas, and workflows private to their first author. A workspace role does not grant access to another person's item. Only the first author can change or archive an item.

To share an item, add user IDs to `content.access.readers` in a new version. The current version and the requested version must both grant access. Sharing a new version does not expose private older versions. Removing a reader also blocks that reader from shared older versions and event history.

```json
{
  "access": {
    "projectId": "10000000-0000-4000-8000-000000000003",
    "readers": ["10000000-0000-4000-8000-000000000004"]
  }
}
```

A project ID groups items for searches. Use `projectId` with `catalog.list`. Project membership and access grants for whole projects are not built yet. An item needs an explicit reader grant even when project IDs match. This prevents a project tag from granting access by itself.

```mermaid
flowchart TD
  Request[Read item] --> Member{Current workspace member?}
  Member -->|No| Deny[Hide item]
  Member -->|Yes| Author{First author?}
  Author -->|Yes| Read[Read item]
  Author -->|No| Both{Reader in current and requested versions?}
  Both -->|Yes| Read
  Both -->|No| Deny
```

## Use the dashboard

Open Your workspace and enter a Project ID to filter the list. New drafts start in that project. Leave readers empty to keep a draft private. Enter one reader user ID per line to share the new version. The project ID does not grant access to anyone.

Select **Reuse my exact copy if it exists** before saving to use exact deduplication.

![Private catalog controls](/dashboard-images/private-catalog.png)

## Reuse an exact copy

Set `deduplicate` to `true` when you call `catalog.create`. Titan returns your existing active item when its full content matches. The check includes the project ID and readers. It does not merge text or grant access. Without this option, Titan creates a separate item. A retry with the same request key returns the saved result.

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

{{results}}
