---
description: Find the Titan version and dashboard address.
---

Call Titan's about MCP tool first. Report its version, dashboard URL, and health checks. If MCP is disconnected, run the command below. Do not describe a failed check as a healthy installation.

```bash
bun "${CLAUDE_PLUGIN_ROOT}/main.ts" about
```

The default state folder is ~/.titan/server-v2. Set TITAN_STATE_DIRECTORY to choose another folder. Titan skills stay in MCP; this command only manages the local connection.
