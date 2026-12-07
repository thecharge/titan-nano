---
description: Start the local Titan server.
---

Run the command below using the harness background process controls. Keep the process running. Wait for the ready message. Then call Titan's about MCP tool. If the HTTP connection failed before startup, reconnect Titan in the client's MCP controls. Use the same state folder as bootstrap. Do not start a second server when this one is already running.

```bash
bun "${CLAUDE_PLUGIN_ROOT}/main.ts" start
```

The default state folder is ~/.titan/server-v2. Set TITAN_STATE_DIRECTORY to choose another folder. Titan skills stay in MCP; this command only manages the local connection.
