# Titan v2 review branch readiness

## Release status

The review branch is open for development. It has not met the production release gate. OpenSpec shows 3 of 32 repair tasks complete and 0 of 274 product tasks accepted. The repository release check reports 926 pending scenarios across active and archived changes.

## First patch

The push hook tests an exported Git tree. A Git tree identifies the exact tracked files and their contents. The hook now uses that tree, the Bun version, the platform, and the test list to identify a shard receipt. A shard receipt records a passing group of tests. Runs without a tree from the hook skip receipt reuse. The regression tests stage changes to proofs, docs, settings, patches, OpenSpec, and Lefthook. Each staged change produces a new key. The repair task stays open pending a timed repeat and an independent MCP check.

## Confirmed release blockers

1. The push hook leaves the mutation end-to-end test out of its test groups. It does not run the separate mutation command. A mutation test checks whether the tests catch a deliberate code fault. See `packages/constants/src/coverage.ts` and `packages/constants/src/hooks.ts`.
2. Release preparation accepts pass or fail flags from the caller. It does not check the test and review records against the submitted source digest. See `packages/catalog/src/specs.ts`.
3. The upgrade API records phases such as backup and verification. The phase method does not take a backup, start the next server, or check its health. The release check accepts a signature flag from the caller. See `packages/catalog/src/upgrades.ts` and `packages/types/src/upgrades.ts`.
4. The dashboard renders the saved run history. The React rebuild and browser acceptance remain open in the repair tasks. See `packages/server/src/dashboard-runs.ts` and the [repair tasks](../tasks.md).

## Next checks in order

1. Include the skipped verification in the normal push path. Time a repeat on the same tree and a run with a changed tree.
2. Run the same workflow through Codex and Claude Code using vendor stubs. Cover parallel claims, interruption, resume, and explicit run acceptance.
3. Bind release preparation to saved evidence for the exact revision under review.
4. Send requests during an upgrade between two running revisions. Record failed health checks and recovery after an interrupted upgrade.
5. Test the dashboard audit trail and workflow controls in a browser against a new workspace.
