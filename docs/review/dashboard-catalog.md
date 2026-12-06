# Use the Titan dashboard

Open the running server at <http://127.0.0.1:7733/dashboard>. The dashboard, API, MCP, and streams use the same server and PostgreSQL database. The local dashboard acts with the configured server identity. Keep it on loopback.

## Author and inspect a saved item

1. Select knowledge, skill, persona, or workflow in the left navigation.
2. Enter a title and edit the named fields in **Create a draft**. Use **Advanced JSON** to inspect the complete request.
3. Select **Create a draft**. The selected item shows its ID, version, content, and file hash.
4. Open **Edit this draft**. Change its named fields and select **Save a new version**.
5. To archive it, open **Archive this item** and select its button.

The server checks each request with the shared API and MCP contract. The expected version prevents an old browser page from overwriting a newer edit. The request key identifies one intended change. Keep that key when you retry the same request. A rejected request shows an error. Archiving keeps the history for people who can read it. It removes the item from the current list.

On narrow screens, select **Menu** to open navigation. Press Escape inside navigation to close it and return focus to Menu.

The selected item has a marked card and current-page link. Open **Record details** on its card to read its ID and content check. These details stay closed while you browse. Open the build notice to read current limits. Connection identifiers stay under **Connection details** in the footer.

Use **Search titles** to filter the list. Select a title to read its current version. Use **Next page** to read more items. Refresh to read later changes.

## Read skills, personas, and knowledge

Skills show their instructions as Markdown. Personas show their goal. Knowledge shows the note, who can read it, and its source count. Saved knowledge is marked **Not checked**. A preview shows headings, lists, links, and code blocks. Skills also read MDX, which adds named components to Markdown. Use `Note` or `Callout` for a notice. Raw HTML, unknown components, imports, and embedded expressions remain text. Titan does not run authored code.

```mdx
<Note>Read the **latest version** before changing an item.</Note>
```

![Skill instructions with a code block](./images/dashboard-skill.png)

![Persona goal preview](./images/dashboard-persona.png)

![Knowledge note and check status](./images/dashboard-knowledge.png)

## Author a workflow definition

1. Select **Workflows**, enter a title, and select **Add step**.
2. Enter a unique **Step name**. Enter the **Skill ID** and its saved **Skill version**.
3. Set a persona ID and version when the step needs one.
4. Add another step. Use **Run after (step names, comma separated)** to list earlier steps.
5. Select **Create a draft**. Inspect the diagram and saved inputs.

Use an item's ID and version from its selected view. A saved version identifies the exact instructions. The server rejects missing items and loops between steps. **Remove step** removes an unsaved step. Skills and personas also have **Add saved item** controls.

The diagram shows dependencies between saved steps:

```mermaid
flowchart LR
  inspect[Read the test results] --> review[Review the result]
  review --> revise[Revise the draft]
```

![Workflow definition and dependency diagram](./images/dashboard-workflow.png)

Titan saves these steps and shows their diagram. Open Workflow runs to start a saved version with connected harnesses. The run pins its inputs and saves claims and reports in PostgreSQL. Script execution and independent release decisions remain unfinished. See the workflow run guide for its checked path and limits.

## Read and edit JSON

Open **Advanced JSON** to edit the complete request. The syntax preview marks keys, strings, numbers, and booleans. Named fields and JSON stay in sync. Invalid JSON blocks the browser submission. The server still checks every submitted request.

```json
{
  "requestKey": "one-intended-change",
  "content": {
    "kind": "skill",
    "title": "Review test results",
    "instructions": "Read the latest version before changing an item.",
    "dependencies": []
  }
}
```

![Highlighted JSON editor](./images/dashboard-json.png)

## Use the documentation section

Select **Documentation** in the left navigation. Select a guide above the page. Titan shows the generated Markdown, code blocks, diagrams, and test screenshots. It checks each guide against its source and output hashes. Missing or changed guides show as unavailable. Guides remain staged until the complete documentation gate passes.

To repeat the dashboard journeys and generate this guide, run:

```bash
bun test testing/e2e/server/dashboard.test.ts testing/e2e/server/dashboard-docs.test.ts
```

The command needs the configured local PostgreSQL test database and the installed Chrome browser. Screenshots use synthetic saved items. They do not include your private knowledge.

## Read activity and logs

Select **Activity and logs** to read the latest retained traces, metrics, and logs in your workspace. Open a row to inspect its stored signal. The page shows exporter failures since server startup. Queued signals may appear after the next collection interval. An empty list does not prove healthy collection. Full retention controls, filtering, and trace correlation remain incomplete.

The matching API operation is `telemetry.read`. The MCP tool is `telemetry_read`. It accepts an optional signal, an older-record cursor named `before`, and a limit of at most 20 records. It rejects a caller-supplied workspace. Current membership determines the workspace.

## Connect an MCP client

With Titan running, print the native setup command for your client:

```bash
bun run titan client-config codex http://127.0.0.1:7733
bun run titan client-config claude http://127.0.0.1:7733
bun run titan client-config antigravity http://127.0.0.1:7733
```

The output includes registration and inspection commands. It does not change your profile. After registration, ask the client to list Titan skills with `skills_list`. Skills remain in the server library. No separate skill file installation is required.

## What these tests checked

The dashboard uses the public sndv.xyz orange, charcoal, and light-grey colors with local system fonts. The current screenshots cover light and dark browser settings. Full font and visual checks remain open. The browser tests use the installed Chrome on this Linux host. They do not prove macOS or Windows behavior.

This preview does not implement the complete v2 product. Swarm execution, source checks, reading formal proofs, links between Titan servers, configuration editing, and upgrades remain unfinished. Those missing capabilities have no decorative controls that imply they work. The complete release gate still blocks promotion to main.

## Test results

Producer: `dashboard-catalog`.

Browser: Chrome local documentation browser on the current Linux host. The installed browser is not a pinned cross-host visual baseline. The browser created, inspected, edited, and retired real PostgreSQL catalog records through the same server. MCP and API reads observed the same committed records. Wide and narrow views had no horizontal page overflow. The light and dark screenshots are current captures. They do not prove complete v2 dashboard coverage. Selected item cards show the current title and version. Record identifiers stay inside keyboard-accessible details until opened.

Runtime: Bun 1.4.5.

Input SHA-256: `7df991faf060d208b80fe1f62ecb69c58a890fd4c45da4c0c4b8111d69109bb4`.

This output remains staged. The complete documentation gate has not passed.
