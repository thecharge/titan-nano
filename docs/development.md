# Develop Titan v2

Read the [development rules](../DEV_RULES.md) and the [active OpenSpec tasks](../openspec/changes/pivot-to-shared-swarm-service-v2/tasks.md). Work in task order and group at most ten related tasks in a batch. Keep each task open until its acceptance checks pass.

## Set up the checkout

Use the Bun version in `package.json`. Run `bun install --frozen-lockfile` and `bun run hooks:install` from the repository root. Start the local test database with `bun run container test-db-start`. Docker is the default. To use Podman, set `TITAN_CONTAINER_ENGINE=podman` for the container commands.

## Run local CI, SAST, and 24 QA layers

GitHub Actions stays disabled by repository rule (`DEV_RULES.md`). Every check runs locally through Lefthook and `tooling/scripts/`:

- Security and SAST: `bun run check:sast` (CWE-78, 79, 89, 95, 295, 327), `secretlint`, `bun run check:boundaries`, `bun run check:lint-policy`.
- Code and typing: `bun run typecheck`, `bun run lint`, `bun run check:structure`, `bun run check:quality`, `bun run check:unused`, `bun run check:schemas`.
- Formal and QA plan: `bun run check:qa` (verifies all 24 layers in `packages/constants/src/qa.ts`), `bun run check:formal` (6 Dafny 4.11.0 models).
- Docs and OpenSpec: `bun run check:specs`, `bun run check:docs`, `bun run check:spelling`, `bun run check:links`, `bun run check:readmes`.
- Full check gate: `bun run check` or `bun run check:staged`.

Keep the commit and push hooks enabled. Confirm that GitHub Actions stays disabled before pushing.

## Use the v2 service

When checking a branch with a different migration history, use a fresh test schema. Export `TITAN_VERIFICATION_SCHEMA=titan_verify_review1` and run `bun run test:prepare`. Keep that setting for the tests and Git hooks. Choose a new suffix for an older or incompatible revision. Do not reset the shared PostgreSQL instance.

Follow the [v2 preview guide](preview.md) to start Titan and connect a harness. Discover the available MCP tools before claiming work. Record the task, observed checks, and any missing release evidence. Test with local vendor stubs. Record Podman and Docker results separately.

Edit documentation inputs under `documentation/inputs`. Run the registered end-to-end scenarios to produce release guides. The [quality guide](../documentation/inputs/quality-checks.md) lists the 24 testing and security layers. The [qualification report](../openspec/changes/pivot-to-shared-swarm-service-v2/research/qualification-report-v2.md) summarizes local verified checks and open external-host items.
