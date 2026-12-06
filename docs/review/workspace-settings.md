# Change workspace settings

Open **Settings and integrations** in the dashboard. Only a workspace owner can read or change these settings. The changes apply to that workspace.

Catalog changes, Skill discovery, and Event reads and streams have On and Off controls. Preview and save them like other settings. They apply without a server restart. Settings and saved data remain available. See the [feature switch guide](http://127.0.0.1:7733/dashboard?view=docs&doc=service-controls) for their limits.

## Use the controls

Use **Find a setting** to search the control names. Each control shows its active value, proposed value, default, and allowed range.

1. Change a value.
2. Select **Preview changes**. The preview does not save it.
3. Check the proposed and active values.
4. Select **Save settings**.
5. Read **Saved changes** to see the saved version, person, time, and values.

The page-size control changes the number of items on each catalog page. The next page load uses the saved value.

The event interval controls the wait between checks when there are no new events. The interval uses milliseconds. Open streams check for saved interval changes within 250 milliseconds. You do not need to reconnect or restart Titan.

The stream limit controls how many event streams this workspace can open on this server. Lowering it does not close existing streams. Titan refuses new streams until enough streams close.

The request limit sets the number of admitted operations for each person in this workspace. The default is 10000 requests in 60000 milliseconds. API, MCP, SDK, dashboard operations, and event reads share one saved count. Script files, style files, and basic health checks do not use that count. Saved images still require a checked read. Rejected calls do not use another place in the window.

The request window sets when that count starts again. PostgreSQL keeps the count during server replacement. Changes apply to the next operation without a restart. Lowering a limit can block new calls until the window ends. Basic health checks remain available. A refused HTTP call returns status 429 and a `retry-after` header in seconds. MCP returns `REQUEST_LIMIT`. The SDK exposes that error code too.

```mermaid
flowchart LR
  Read[Read the saved version] --> Edit[Edit values]
  Edit --> Preview[Preview without saving]
  Preview --> Save[Save with the version read]
  Save --> Check[Requests and open streams use saved values]
  Save --> History[Keep person and change history]
  Save --> Conflict[Refuse an outdated version]
```

![Settings on a desktop](./images/dashboard-settings.png)

![Settings on a phone](./images/dashboard-settings-mobile.png)

## Use MCP or the API

```text
Call settings_read. Show the current values and limits.
Preview my change with settings_preview before saving it.
Use settings_update with the version read and a new request key.
Read settings_history to confirm the saved change.
```

```bash
curl --fail --request POST http://127.0.0.1:7733/api/settings.read \
  --header 'content-type: application/json' --data '{}'
```

The same contracts are in the installed SDK:

```typescript
const current = (await titan.call("settings.read", {})).result;
const values = { ...current.values, dashboardPageSize: 10 };
await titan.call("settings.preview", {
  expectedRevision: current.revision,
  values,
});
const change = {
  expectedRevision: current.revision,
  requestKey: crypto.randomUUID(),
  values,
};
await titan.call("settings.update", change);
const history = await titan.call("settings.history", { limit: 10 });
```

Keep the request key when you retry the same change. A repeated request returns its saved result. Titan rejects a reused key with different values. It also rejects changes based on an outdated version. Read the current settings before you edit again.

## Current limits

GitHub, GitLab, Jira, and Slack adapters are not implemented. They cannot be enabled here. Do not paste credentials into these controls. Titan rejects unknown fields, including tokens.

These workspace controls do not yet manage server host settings, databases, authentication, deployment, plugin installation, or updates. Complete configuration coverage and full v2 delivery remain pending.

The test uses the local PostgreSQL fixture and local browser. It does not use a live provider account. These checks are not formal proofs.

## Test results

Producer: `workspace-settings`.

The SDK changed the interval on an open event stream without reconnecting or restarting Titan. The browser edited request limits and window lengths without a restart. MCP calls shared the checked PostgreSQL count, which survived server replacement. The browser checked preview, save, search, history, and both screen widths. An outdated form and a request from another origin were refused. A new server read the same saved workspace settings from PostgreSQL. The screenshots come from the checked local browser journey. Provider adapters, complete configuration coverage, and formal proofs remain pending.

Runtime: Bun 1.4.5.

Input SHA-256: `2823319566e36f61520c555419a4db45c709f72af28408743b83235d4241ef63`.

This output remains staged. The complete documentation gate has not passed.
