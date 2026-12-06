---
name: install-titan-v2
description: Install and verify a local Titan v2 preview with Docker or Podman.
---

# Install Titan v2 locally

Start in the Titan v2 checkout. Use the Bun version in `package.json` and install Git. Choose Docker or Podman. Set `TITAN_CONTAINER_ENGINE=podman` for bootstrap when using Podman. Docker is the default.

Choose a new private installation folder. Record that path for the next commands:

```sh
sh install.sh "$HOME/titan-v2-preview"
bun "$HOME/titan-v2-preview/main.ts" bootstrap
bun "$HOME/titan-v2-preview/main.ts" start
```

Keep the server running. In another terminal, check the installed client and server:

```sh
bun "$HOME/titan-v2-preview/main.ts" about http://127.0.0.1:7733
```

Confirm the server reports a v2 version and a ready database. Open `http://127.0.0.1:7733/dashboard`. Use the Titan connection skill for your harness. Keep the saved state folder for later starts. If startup fails, check the startup guide before retrying.

Print the settings for your harness before you install them. Replace `codex` with `claude`, `antigravity`, `opencode`, or `t3code` when needed:

```sh
bun "$HOME/titan-v2-preview/main.ts" client-config codex http://127.0.0.1:7733
```

Follow the harness guide to register the local server with the selected project and profile. If it reports a conflicting Titan entry, inspect that entry before changing it. Then open the harness and call `about` on its Titan MCP connection. Compare the version and dashboard address with the installed command.
