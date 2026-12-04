---
description: Check the local Titan installation.
---

Run the command below. Read its status and next action. It checks the saved installation without printing credentials. If setup is missing, use /titan:bootstrap. If the server is stopped, use /titan:start.

```bash
bun "${CLAUDE_PLUGIN_ROOT}/main.ts" doctor
```

The default state folder is ~/.titan/server-v2. Set TITAN_STATE_DIRECTORY to choose another folder. Titan skills stay in MCP; this command only manages the local connection.
