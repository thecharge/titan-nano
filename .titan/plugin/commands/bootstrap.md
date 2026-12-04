---
description: Prepare private Titan settings and PostgreSQL.
---

Run the command below. It creates private settings and data folders outside the plugin. With no supplied database, it starts one PostgreSQL container through Docker or Podman. Set TITAN_CONTAINER_ENGINE to podman when required. Never print settings.json or postgres.env. Keep the saved settings for later starts.

```bash
bun "${CLAUDE_PLUGIN_ROOT}/main.ts" bootstrap
```

The default state folder is ~/.titan/server-v2. Set TITAN_STATE_DIRECTORY to choose another folder. Titan skills stay in MCP; this command only manages the local connection.
