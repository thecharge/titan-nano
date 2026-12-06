# Develop Titan v2

Read the [development rules](../DEV_RULES.md) and the [active OpenSpec tasks](../openspec/changes/pivot-to-shared-swarm-service-v2/tasks.md). Work in task order and group at most ten related tasks in a batch. Keep each task open until its acceptance checks pass.

## Set up the checkout

Use the Bun version in `package.json`. Run `bun install --frozen-lockfile` and `bun run hooks:install` from the repository root. Start the local test database with `bun run container test-db-start`. Docker is the default. To use Podman, set `TITAN_CONTAINER_ENGINE=podman` for the container commands.

Run `bun run check:specs`, `bun run typecheck`, and `bun run lint` during development. Run the tests affected by your change. Run `bun run check` for the repository checks. Keep the commit and push hooks enabled. Confirm that GitHub Actions cannot run before pushing.

## Use the v2 service

When checking a branch with a different migration history, use a fresh test schema. Export `TITAN_VERIFICATION_SCHEMA=titan_verify_review1` and run `bun run test:prepare`. Keep that setting for the tests and Git hooks. Choose a new suffix for an older or incompatible revision. Do not reset the shared PostgreSQL instance.

Follow the [v2 preview guide](preview.md) to start Titan and connect a harness. Discover the available MCP tools before claiming work. Record the task, observed checks, and any missing release evidence. Test with local vendor stubs. Record Podman and Docker results separately.

Edit documentation inputs under `documentation/inputs`. Run the registered end-to-end scenarios to produce release guides. The [quality guide](../documentation/inputs/quality-checks.md) describes the checks. The [OpenSpec tasks](../openspec/changes/pivot-to-shared-swarm-service-v2/tasks.md) track release discovery, upgrades, and rollback.
