# Projects and private spaces

Use Projects and spaces to keep work separate on one Titan server. Each browser or harness connection selects its own space.

## Create and select a project

Open Projects and spaces. Enter a name and description. Select Create project. You become the first project owner.

Open the project to change its name, members, or state. Add a member by ID and choose a role. Save the project.

The member list shows current names, project roles, and active states. The editor uses each name above its member ID.

Use `projects.people` to read this list through API, MCP, or SDK. Use `search`, `limit`, and `after` to find another page.

This list includes only current project members. It does not expose account sign-in links or people outside the project.

Project owners can change membership. Editors can change permitted items. Readers can read permitted items. Workspace access still applies.

Select Use this project. The current space appears above the page. New drafts use this space. Select Use private space to return.

A project member cannot read private items through membership alone. Share each item with named users or explicit reader or writer projects.

![Project selection on a wide screen](./images/dashboard-projects.png)

## Use the SDK

Keep one SDK client for each connection. New clients get separate connection IDs. Supply a saved ID to keep a connection across restarts.

A connection ID selects a space. It does not grant account access. Signed account checks still apply when sign-in is enabled.

```typescript
import { TitanClient } from "@titan/sdk";

const titan = new TitanClient({ origin: "http://127.0.0.1:7734" });
const project = await titan.call("projects.create", {
  requestKey: crypto.randomUUID(),
  name: "Release work",
  description: "Check the next release together.",
});
const current = await titan.call("projects.selection", {});
await titan.call("projects.select", {
  requestKey: crypto.randomUUID(),
  expectedRevision: current.result.revision,
  projectId: project.result.id,
});
console.log(titan.contextId);
```

The API uses `/api/v1/projects.create`. The MCP tool is `projects_create`. Other project operations follow the same naming rule.

API clients send `x-titan-context` with their connection ID. Installed harness settings include a connection ID in the MCP URL.

Different harnesses and installation folders use different IDs. Repeating the same installation keeps its ID. Dashboard browsers use a separate cookie.

## Read changes and close a connection

Use `projects.list` to find projects by name and state. Send `limit` and `after` to read another page.

Use `projects.history` to read saved versions. Current and past membership both limit visible history. Removed members cannot read project records.

Use `projects.contexts` to list your connections. Use `projects.release` to close the current connection. Its space returns to private.

Open Harness connections below the project list to inspect your saved connections. Expand a connection to see its ID, space, and version.

Choose a space and select Save connection space. The list includes private space and open projects on the current project page.

Find another project above if it is missing from this list. Each connection keeps its own version. A stale change is refused.

Select Close connection to clear an unused connection. This also frees one active connection slot. Save a new space to reopen it.

These actions affect only your account. Another user can use the same connection ID without sharing your selected space or history.

Select Read connection history to inspect saved choices. Use Older connection choices for another page. Use Next connection page to inspect more connections.

```typescript
const choices = await titan.call("projects.contextHistory", {
  contextId: titan.contextId,
  limit: 10,
});
console.log(choices.result);
```

The MCP tool for this call is `projects_context_history`. The API endpoint is `/api/v1/projects.contextHistory`.

To change another owned connection through the SDK, create a client with its saved `contextId`. Use its current version when selecting or releasing it.

Your own space-choice history remains available after project access ends. It does not expose project content or another user's choices.

```typescript
for await (const event of titan.events({ topic: "projects" })) {
  console.log(event.sequence, event.action, event.revision);
}
```

Store the sequence to reconnect with `after`. Stop a long read with an abort signal. Event switches apply without a server restart.

```mermaid
flowchart TD
  Account[Check current account] --> Connection[Read this connection]
  Connection --> Space[Read selected space]
  Space --> Membership[Check project membership]
  Membership --> Item[Check current and saved item grants]
  Item --> Read[Read permitted content]
  Item --> Deny[Refuse missing access]
```

![Project selection on a narrow screen](./images/dashboard-projects-mobile.png)

## Recover a run after access changes

A workflow run keeps its selected project. Moving this connection to private space does not move the saved run.

Input access is checked again before reading or changing the run. Closing a project or removing access can hide the run.

The run owner can use Stop a run by ID on the workflow runs page. This clears task claims without returning protected inputs.

```typescript
const stopped = await titan.call("runs.stop", {
  id: savedRunId,
  requestKey: crypto.randomUUID(),
});
console.log(stopped.result.state);
```

The reply contains only the run ID, saved version, and stopped state. Other members cannot stop the owner's run through this operation.

Stopping does not undo external work. Repeating the same request returns its saved result. Changed request fields with that key are refused.

## Existing saved data

The project migration creates named projects from earlier item tags. It keeps existing item versions, hashes, and run records unchanged.

Original authors become project owners. Existing named recipients become project members. Membership still does not grant access to other items.

Review imported membership before sharing more work. The update refuses imports that have no owner or exceed the member limit.

Older runs use their saved workflow project. Runs with inputs from different spaces stay hidden under current scope rules. Their owner can stop them.

## Test results

Producer: `project-spaces`.

Desktop and narrow dashboard journeys created a project, edited members, selected it, and saved a skill. Both journeys refused the project skill after switching to private space. Selected pages had no reported axe findings or horizontal overflow. API, MCP, and source SDK journeys checked project changes, history, connection selection, release, and saved event streams. Both browser journeys changed, closed, reopened, and inspected their saved connection. Separate form tests checked other owned connections, paging, and refused edits. This guide does not establish full access conformance, installed SDK acceptance, federation, or the complete development workflow.

Runtime: Bun 1.4.5.

Input SHA-256: `abc137e45275a834a2b1cd93f219d8383d3c09f725db7e06de6cad6cae9f69b1`.

This output remains staged. The complete documentation gate has not passed.
