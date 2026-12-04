# Build Titan locally

Use Bun 1.3.10 from the repository root. Run `bun install --ignore-scripts` before you build.

Run `bun run build` to create `dist/server/main.js`. The build does not need Docker or a running database.

The build disables environment value substitution. Keep local credentials in your runtime environment.

Run `bun run test:local` for unit tests and local command tests. This command tests configuration checks through source code and the built server. It does not run database, MCP, SDK, browser, or complete release checks.

Set the runtime configuration before you start the server:

- `TITAN_DATABASE_URL`: the PostgreSQL connection URL.
- `TITAN_WORKSPACE_ID`: the workspace UUID.
- `TITAN_OWNER_ID`: the owner UUID.
- `TITAN_WORKSPACE_NAME`: the workspace name.

A UUID is a unique identifier. Use separate identifiers for the workspace and its owner.

Run `bun dist/server/main.js check-config` to check the configuration. This command does not connect to PostgreSQL.

Run `bun dist/server/main.js serve` to start Titan. This command requires a reachable PostgreSQL database. The current server accepts loopback connections only. Hosted access remains unfinished.

Press Ctrl+C to stop the server.

{{results}}
