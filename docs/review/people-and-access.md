# People and access

Workspace owners can add members and change access. Open People and access in the dashboard. Each save creates a version.

## Add a member

Enter a name and choose a role. Readers can read permitted records. Editors can also change permitted records. Owners can manage workspace members and settings.

Save the member. Open the saved member to change the role or remove access. Each form sends the saved version. A stale form cannot replace newer work.

Titan refuses to remove or demote the last active owner. Add another active owner before transferring ownership.

![Member controls on a wide screen](./images/dashboard-people.png)

## Link a sign-in account

A link has an issuer URL and an account ID called the subject. Subjects can contain text. They do not need to be UUIDs.

Account links reserve each issuer and subject for one member in this workspace. Removing a link does not transfer it to another member.

Do not put passwords or tokens in account links. Links alone do not enable sign-in. Set signed account tokens in Sign-in settings. Distributed access remains unfinished.

## Use the SDK

The API, MCP, and SDK use the same operation fields. This example creates a reader. Run it from a local owner session.

```typescript
import { TitanClient } from "@titan/sdk";

const titan = new TitanClient({ origin: "http://127.0.0.1:7734" });
const person = await titan.call("people.update", {
  identityId: crypto.randomUUID(),
  expectedRevision: 0,
  requestKey: crypto.randomUUID(),
  name: "Project reader",
  role: "reader",
  active: true,
  bindings: [],
});
const saved = await titan.call("people.read", {
  identityId: person.result.identityId,
});
console.log(saved.result.name);
```

Reuse the same request key and fields when retrying a save. Changed fields with that key are refused.

Use `people.me` to read your membership. Owners can use `people.list`, `people.read`, and `people.history` for other members. Lists and history accept page limits and cursors.

The MCP names use underscores, such as `people_update`. The versioned API path is `/api/v1/people.update`.

## Watch changes

Owners can read saved membership events with `people.events`. The SDK can also open a server-sent event stream. A stream is a connection that receives saved changes.

```typescript
for await (const event of titan.events({ topic: "people" })) {
  console.log(event.sequence, event.entryId, event.revision);
}
```

Use an abort signal to stop a long read. Store the sequence for a later reconnect. Send it as `after` on that reconnect.

Current access applies on every call and stream check. Removed owners cannot keep reading membership events. Event switches apply without restarting Titan.

```mermaid
flowchart LR
  Read[Read the saved member] --> Edit[Change name or access]
  Edit --> Check[Check owner and saved version]
  Check --> Save[Save a new version]
  Save --> Event[Record the change]
  Event --> Watch[Notify permitted streams]
```

![Member controls on a narrow screen](./images/dashboard-people-mobile.png)

## Test results

Producer: `people-and-access`.

Desktop and narrow dashboard tests created a member, changed the role, removed access, and read saved versions. Both dashboard journeys checked page errors and horizontal overflow. Separate reader and editor sessions were refused the private member controls. Account-token checks have a separate guide. Distributed collaboration remains unfinished.

Runtime: Bun 1.4.5.

Input SHA-256: `006f3d4748320c6912b956e53bb424915cddbdc7c18bdfab93fe9a0b9cf1cbf2`.

This output remains staged. The complete documentation gate has not passed.
