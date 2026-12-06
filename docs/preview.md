# Try Titan v2 locally

Use Bun and Git with either Docker or Podman. From the repository root, install the preview into a new private folder:

```sh
sh install.sh "$HOME/titan-v2-preview"
bun "$HOME/titan-v2-preview/main.ts" bootstrap
bun "$HOME/titan-v2-preview/main.ts" start
```

Docker is the default. For Podman, set `TITAN_CONTAINER_ENGINE=podman` before bootstrap. Use the same state folder for later starts. The [startup guide](../documentation/inputs/about-and-startup.md) explains state and health checks.

Open `http://127.0.0.1:7733/dashboard`. The Model Context Protocol (MCP) endpoint is `http://127.0.0.1:7733/mcp`. Use the [harness guide](../documentation/inputs/harness-titan-mode.md) to connect Codex, Claude Code, Antigravity, OpenCode, or T3 Code. Call `about` and `capabilities_describe` to inspect all 201 operations across 38 domains. Call `bun run titan call <operation> '<json>'` from the command line.

Inspect local audit events and telemetry at `http://127.0.0.1:7733/dashboard?view=telemetry`, problem boards at `http://127.0.0.1:7733/dashboard?view=boards`, and all 24 quality and SAST layers at `http://127.0.0.1:7733/dashboard?view=about`.

For repository verification, run `bun run test:prepare` before the offline checks. The [container guide](../documentation/inputs/container-commands.md) lists the image and test database commands. The [installation guide](../documentation/inputs/server-installation.md) describes the preview package and its remaining external-host checks.
