# Edit drafts and read live changes

Open the running server's `/dashboard` page. The dashboard uses the same saved items and permissions as the API and MCP.

## Use the menu and lists

Select **Menu** to close or open the navigation. You can reach the button with the keyboard.

Use **Search titles** to filter a list. Set **Items per page** and select **Search**. Use **Next page** to continue. Knowledge also has a **Knowledge space** filter. Private notes remain limited to their owner.

The API and MCP use `catalog.list` and `catalog_list`. Both accept `kind`, `search`, `scope`, `limit`, and `after`. The last item's ID is the next page's `after` value. An empty page ends the list. A full page can have an empty page after it.

```json
{
  "kind": "knowledge",
  "scope": "project",
  "search": "Review",
  "limit": 5,
  "after": null
}
```

## Edit Markdown and preview a workflow

Edit a skill's instructions, a persona's goal, or a knowledge note. Select text and use **Bold**, **Italic**, **Heading**, **List**, **Code block**, or **Link**. Titan keeps Markdown as the source. The draft preview shows the result before you save. It does not run code from the text.

```markdown
## Review the result

Read the **latest saved version**.
```

![Markdown controls and draft preview](./images/dashboard-editor.png)

Workflow steps also update their diagram before saving. Add a step, name it, and choose a saved skill version. An optional persona has its own picker. Open **Choose a saved skill** or **Choose a saved persona**. Enter a title filter and select **Find items**. Use **Next items** to continue. Selecting an item fills its ID and exact version.

```mermaid
flowchart LR
  edit[Edit steps] --> preview[Inspect the draft diagram]
  preview --> save[Save the definition]
  save --> read[Read the saved version]
```

The preview describes the draft. It does not prove that the draft is valid or ready to run. The server checks references and loops when you save. Connected harnesses can use saved definitions through Workflow runs. Script execution and independent review remain unfinished.

## Read live changes

The **Live updates** section shows connection status and the time of the last received catalog event. SSE means server-sent events. Titan sends committed catalog changes over this connection. The browser reconnects from its last received event after a connection fails. Invalid events do not advance that cursor. Lost access stops the connection.

Saved items stay on screen while you edit. Select **Reload saved items** when you are ready to read later changes. Reloading discards unsaved edits. Live events do not replace the text you are writing.

The SDK uses this same stream. API clients can request it directly:

```bash
curl --no-buffer http://127.0.0.1:7733/api/events.read \
  -H 'Content-Type: application/json' \
  -H 'Accept: text/event-stream' \
  --data '{"after":"0","limit":100}'
```

The MCP tool `events_read` returns saved event pages. Keep the returned cursor to read the next page. Current membership applies to every read. These catalog events do not yet include workflow runs, agent messages, or federation.

## Repeat these checks

Run the browser checks with the local PostgreSQL test database and Chrome available:

```bash
bun test testing/e2e/server/dashboard-interactions.test.ts
```

The test saves local catalog fixtures and receives their real SSE events. Fault cases inject a closed stream, malformed data, and denied access. Those cases check recovery behavior. They do not prove multiplayer workflow execution, federation, or Kubernetes installation.

## Test results

Producer: `dashboard-interactions`.

Chrome edited a Markdown skill and drew its formatted draft before saving. The browser read two pages of saved personas and pinned a selected version in workflow JSON. A real PostgreSQL catalog change reached the dashboard through the same SSE operation used by the SDK. Fault tests injected a broken stream and denied access. They do not prove multiplayer execution or federation.

Runtime: Bun 1.4.5.

Input SHA-256: `b28822cf3fab17d5463e12770bcf25a91c51268ff1a9b85f005080fa850a886b`.

This output remains staged. The complete documentation gate has not passed.
