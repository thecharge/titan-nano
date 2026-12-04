# Local library commands

This staged guide covers the local library commands tested by its producer. It does not establish complete v2 delivery or hosted readiness.

Use the saved Bun version from the root package manifest. Set these configuration fields before running Titan:

| Field                  | Purpose                                               |
| ---------------------- | ----------------------------------------------------- |
| `TITAN_DATABASE_URL`   | Connection to the installation's PostgreSQL database. |
| `TITAN_WORKSPACE_ID`   | Identifier for the workspace.                         |
| `TITAN_OWNER_ID`       | Identifier for its configured owner.                  |
| `TITAN_WORKSPACE_NAME` | Display name for the workspace.                       |
| `TITAN_PORT`           | Local server port.                                    |

Keep database credentials in the local secret store or private environment. Do not include them in commands saved for publication.

Check the configuration:

```sh
bun run titan check-config
```

This checks field values. It does not test the database connection.

Start the server:

```sh
bun run titan serve
```

Titan binds to `127.0.0.1`. It creates the database tables and the configured owner. It refuses to take over an existing workspace owned by another user. Use the same owner configuration after a restart.

The server exposes `/openapi.json`, `/api/`, and `/mcp`. Changes require a request key. Updates and deletion also require the expected version. Deletion hides the item from searches and keeps its history for people who can read it. Knowledge drafts remain marked **Not checked**. Saving a note does not prove that it is correct.

Stop Titan with an interrupt or termination signal. The checked journey closes the server, flushes telemetry, and closes its database connections.

{{results}}
