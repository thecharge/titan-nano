# Start Titan and find its dashboard

Titan needs one server and one PostgreSQL database. The plugin includes commands to prepare settings, start the server, check it, and find its dashboard. Installing files does not start a background process.

## Prepare and start

With the installed Claude Code plugin, run `/titan:bootstrap`, then `/titan:start`. The start command asks the harness to keep the server process running. Reconnect Titan in the client MCP controls if its first connection failed before startup.

You can also run the installed entry directly:

```bash
bun /path/to/installed-plugin/main.ts bootstrap
bun /path/to/installed-plugin/main.ts start
```

Bootstrap uses Docker by default. Set `TITAN_CONTAINER_ENGINE=podman` to use Podman. Without a supplied database URL, it creates one PostgreSQL container. It binds the database port to the local computer. It stores database files in the private state folder. It does not create another application service.

The default state folder is `~/.titan/server-v2`. It contains private settings and folders for PostgreSQL, knowledge, artifacts, backups, logs, and configuration. Creating these folders does not prove that every v2 feature is complete. Keep the settings and database files together. Do not copy them into the plugin or a repository.

For project storage, choose a private folder outside tracked source files:

```bash
bun /path/to/installed-plugin/main.ts bootstrap /private/project-state
bun /path/to/installed-plugin/main.ts start /private/project-state
```

Use the same state folder for every later start. Bootstrap preserves saved settings on retry. It refuses a state folder that other users can read or that uses a symbolic link. Set `TITAN_DATABASE_URL` through your normal secret store before the first bootstrap to use an existing database. Do not print that URL.

## Apply database changes

Startup records each database change with its version and a checksum, which checks that its SQL text has not changed. Titan applies pending changes in one transaction. If a change fails, PostgreSQL rolls back that transaction. A later start can retry it.

The checked recovery cases stop a migration process with SIGTERM and SIGKILL while a table lock blocks its transaction. PostgreSQL removes the partial changes and their saved history. Starting again applies the pending changes. These cases do not prove recovery from power loss or damaged storage.

A lock wait stops after five seconds. Each SQL statement has a thirty-second time limit. These limits apply only inside the startup transaction. A current database does not need its tables rebuilt on each start.

Titan refuses to start when saved change versions or checksums do not match its code. Use matching code or a checked backup before starting it again. Keep applied SQL changes unchanged when adding a later version. This check covers saved change history. It does not check every table for changes made outside Titan.

## Ask for the dashboard

```text
Call Titan's about tool. Tell me the Titan version, dashboard URL,
and any failed health checks.
```

The same information is available through HTTP and the SDK:

```bash
curl --fail http://127.0.0.1:7733/about
bun /path/to/installed-plugin/main.ts about http://127.0.0.1:7733
```

```typescript
const info = await titan.call("about", {});
console.log(info.result.version, info.result.dashboardUrl);
```

Open **About Titan** in the dashboard to see the same basic checks. The reply contains no database password or private file path. A ready reply checks workspace access and recorded activity export failures. It does not prove complete v2 delivery.

```mermaid
flowchart LR
  Install[Install the plugin] --> Setup[Bootstrap private settings]
  Setup --> Start[Start the Titan server]
  Start --> About[Call about through MCP]
  About --> Dashboard[Open the dashboard]
  Start --> Doctor[Run doctor if a check fails]
```

![About Titan on a desktop](./images/installed-about.png)

![About Titan on a phone](./images/installed-about-mobile.png)

## Check a stopped installation

```bash
bun /path/to/installed-plugin/main.ts doctor
```

Doctor reads saved settings, checks the server, and checks whether PostgreSQL accepts a connection. It returns a nonzero exit code when a check fails. If the server is stopped, start it with the same state folder. Doctor does not delete data or print saved credentials. Stop the foreground server with Ctrl+C, or use the harness controls for its background process. The database and saved files remain available for the next start.

## Test results

Producer: `about-and-startup`.

The installed bundle prepared private user and project settings, preserved them on retry, started the same server, and stopped cleanly. HTTP, MCP, SDK, and installed Codex, Claude Code, and Antigravity clients read the about tool using local model fixtures. Doctor checked the running server and then reported its stopped state while PostgreSQL stayed reachable. The installed start found 24 saved database change versions with checksums. Separate migration processes stopped under SIGTERM and SIGKILL. PostgreSQL removed their partial changes and saved history. Retrying applied 24 versions. This journey used the existing test PostgreSQL database. Managed-container startup and other host systems have separate checks.

Runtime: Bun 1.4.5.

Input SHA-256: `1bc8525fca88e72385623f84b54c1dd8d0dbafb070f407236098f5c628ba61df`.

This output remains staged. The complete documentation gate has not passed.
