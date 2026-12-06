# Install a server preview

Use this guide to test a built server outside the source tree. You need the saved Bun runtime and tar command. This command installs a local preview. Complete container installation and upgrade checks remain open.

From the repository root, run the tests, build, and pack the server. Start the local test PostgreSQL database first. The preparation command checks the required database and browser tools.

```bash
bun run test:prepare
bun run test
bun run build
bun run pack:preview
```

Choose a new directory under an existing parent directory. Use an absolute path for each argument:

```bash
bun run install:preview /path/to/repository/dist/preview/titan-server-0.2.0-alpha.1.tgz /path/to/new-titan-preview
```

The command checks the archive file list, manifest, size limits, and secrets before creating the destination. It copies the checked snapshot. It does not reopen the original archive after the checks. It refuses an existing destination or a parent path with symbolic links. The directory is private. It installs the server bundle and local plugin commands.

Run the installed bundle to print the client settings:

```bash
bun /path/to/new-titan-preview/main.js client-config codex http://127.0.0.1:7733
bun /path/to/new-titan-preview/main.js client-config claude http://127.0.0.1:7733
bun /path/to/new-titan-preview/main.js client-config antigravity http://127.0.0.1:7733
```

These commands print settings and registration commands. They do not change a client profile or start Titan. To prepare and start the installed server, run these commands:

```bash
bun /path/to/new-titan-preview/main.ts bootstrap
bun /path/to/new-titan-preview/main.ts start
```

Use the [startup guide](./about-and-startup.md) for private storage and health checks. You can also use `/titan:bootstrap` and `/titan:start` after loading the plugin in Claude Code. Skills remain in the server library. No separate skill files are installed.

If a write fails, inspect the new destination before retrying. It can contain an incomplete preview. The installer does not remove that directory or replace existing files on a retry. It does not run package scripts, install dependencies, create global commands, start containers, or update PostgreSQL. It does not yet verify release signatures or prove crash recovery across all installed files. Keep the preview out of production until the complete release gate passes.

## Test results

Producer: `single-server-installation`.

The scenario installed the checked archive into a new private directory. The installed bundle printed native client settings without connecting to a database or model. The destination included the single server bundle and local plugin start, setup, about, and doctor commands. This is local preview evidence. Complete container installation and upgrade acceptance remain open.

Runtime: Bun 1.4.5.

Input SHA-256: `11de23939b5327925ced8d7c2f71190d63d1451c30e2159c9923c87a1b256467`.

This output remains staged. The complete documentation gate has not passed.
