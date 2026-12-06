# Local container commands

Use the repository root and Bun 1.4.5. Docker is the default command name. To select Podman, set `TITAN_CONTAINER_ENGINE` to `podman` in your shell. A Docker CLI connected to Podman can use the default setting. CLI means command-line interface.

Run `bun run test` before packaging. The suite needs the local test PostgreSQL database and browser tools. It generates every registered guide and checks the complete guide package.

Run `bun run build`, then `bun run pack:preview`, then `bun run container build` to build the server image. Missing or changed guides block packaging. The image includes the server, checked guides, license, and third-party notices. The build context excludes local knowledge and state. The Docker command uses its classic builder to avoid a separate BuildKit container. This builder mode depends on the installed Docker version.

The server accepts a checked JSON file through `serve-config`. The config package reads the file and rejects oversized files, symbolic links, invalid fields, and unsafe addresses. This command does not read server settings from environment variables.

```shell
bun dist/server/main.js serve-config /private/titan/server.json
```

Local file settings use `host: "127.0.0.1"`. A local container can use `host: "0.0.0.0"` only with an explicit loopback `origin`, such as `http://127.0.0.1:7734`. Publish that port on host loopback only. The origin supplies the addresses returned through MCP discovery and About. Keep the config file private and mount it read-only. An installed server also needs its database URL, workspace ID, owner ID, workspace name, port, and connection limit.

This file path does not provide hosted authentication or apply file changes to a running process. Mac and Windows container qualification remains open. Distributed access still needs its required access checks.

Run `bun run container test-db-start` to create the test database. The command waits for PostgreSQL readiness before it returns. It uses a named test volume and publishes the database on loopback port 65439. This fixture accepts password-free connections. It must contain only synthetic test data. It is not the persistent storage plan for an installed Titan.

Run `bun test testing/unit testing/integration testing/e2e` to test the fresh implementation. These tests do not establish full product or release readiness.

Run `bun run container test-db-stop` to stop the test database and retain its volume. Then run `bun run container test-db-remove` to remove its stopped container and test data. Removal checks the exact resource names and ownership labels. It does not prune other installations.

Run `bun run container status` to list matching test containers. Add `--dry-run` to any container command to print its main command without executing it. The printed plan does not include preparation, readiness checks, or later volume removal.

## Test results

Producer: `local-container-commands`.

The scenario checked the dry-run command through the podman selection. A server started from a checked JSON file and answered About through MCP against PostgreSQL. No engine process or container was started by this scenario. Image execution and Mac and Windows qualification remain outside its evidence.

Runtime: Bun 1.4.5.

Input SHA-256: `a53dc3792dbbb001107c1f86b00c800144ceb20373dcd5b8baa5d8b6976e80de`.

This output remains staged. The complete documentation gate has not passed.
