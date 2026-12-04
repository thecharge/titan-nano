# Local container commands

Use the repository root and Bun 1.3.10. Docker is the default command name. To select Podman, set `TITAN_CONTAINER_ENGINE` to `podman` in your shell. A Docker CLI connected to Podman can use the default setting. CLI means command-line interface.

Run `bun run build`, then `bun run pack:preview`, then `bun run container build` to build the server image. Packaging needs passing document scenarios. The image includes the server, checked guides, license, and third-party notices. The build context excludes local knowledge and state. The Docker command uses its classic builder to avoid a separate BuildKit container. This builder mode depends on the installed Docker version.

The current server binds to loopback inside the container. A normal published Docker port cannot reach that address. The image is not yet a checked Docker installation path on Mac or Windows. Do not expose an unauthenticated server to fix this gap. Distributed access still needs its required access checks.

Run `bun run container test-db-start` to create the test database. The command waits for PostgreSQL readiness before it returns. It uses a named test volume and publishes the database on loopback port 65439. This fixture accepts password-free connections. It must contain only synthetic test data. It is not the persistent storage plan for an installed Titan.

Run `bun test testing/unit testing/integration testing/e2e` to test the fresh implementation. These tests do not establish full product or release readiness.

Run `bun run container test-db-stop` to stop the test database and retain its volume. Then run `bun run container test-db-remove` to remove its stopped container and test data. Removal checks the exact resource names and ownership labels. It does not prune other installations.

Run `bun run container status` to list matching test containers. Add `--dry-run` to any container command to print its main command without executing it. The printed plan does not include preparation, readiness checks, or later volume removal.

{{results}}
