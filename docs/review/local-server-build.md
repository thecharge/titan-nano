# Build Titan locally

Use Bun 1.4.5 from the repository root. Run `bun install --ignore-scripts` before you build.

Run `bun run build` to create `dist/server/main.js`. The build does not need Docker or a running database.

In a Git checkout, the build adds the first-parent commit count and full commit ID to the server version. It adds `dirty` when the checkout has local changes. The MCP About tool, capability discovery, and the dashboard About page report the built version. A source export without Git uses the base version.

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

## Test results

Producer: `local-server-build`.

The scenario ran the root build command and read its server output. The output excluded the synthetic environment probe used during the build. No database, container, model, or external provider was used by this scenario.

Runtime: Bun 1.4.5.

Input SHA-256: `191e162e57d30798b080983a956f39d088a0d566745e20d1192dcc248f011d46`.

This output remains staged. The complete documentation gate has not passed.
