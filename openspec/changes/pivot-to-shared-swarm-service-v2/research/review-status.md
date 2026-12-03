# Review checkpoint

## Review scope

Review the existing change `pivot-to-shared-swarm-service-v2` on branch `review/titan-v2` in the original repository. Its separate worktree is `<local-worktree>`. Implementation work was prepared in the isolated `delivery/titan-v2` clone. The original main checkout and its unrelated staged work remain untouched. This checkpoint prepares a staged diff for review. It does not declare the product delivered.

## Immediate storage correction

Dedicated containers retain an explicit user home and registered project spaces. User and project knowledge keep separate owners, revisions, artifact roots, and query scopes. Reading both spaces never promotes or shares private knowledge.

The design replaces hidden-only volume storage with explicit local folders mounted into their assigned containers. These folders hold PostgreSQL data, user and project knowledge files, artifacts, backups, telemetry, and configuration. Database files mount only into the database container. Startup checks ownership, permissions, installation conflicts, links, effective mounts, and recovery. The dashboard exposes storage scope and permitted changes. Hosted callers cannot create server mounts from client paths.

The same change contains ten new scenarios and three pending tasks for this correction. The current inventory has 190 tasks and 321 scenarios. One inventory task is complete. All 189 other tasks remain open. Local folder preparation, Compose wiring, scoped catalog operations, and cross-platform acceptance remain implementation work. The corrected design is not evidence that these behaviors already run.

## Script cleanup

Active documentation and specification commands now use TypeScript. The obsolete active Python checker scripts and their old test driver are removed. Their replacements retain negative fixtures. Historical comparison scripts stay under research as historical evidence. They are not production services or delivery dependencies. The authoring skill retains its separate required helper. No generated dependency caches or test executables enter the staged change.

## Verification boundary

The PostgreSQL foundation passed 22 focused real-database contracts before the readiness-lock correction. The source review then found an unbounded readiness read. The fix and an additional real-lock regression then passed. The final targeted run passed 164 cases across PostgreSQL, sandbox, attribution, source grouping, and document checks. This includes 23 real PostgreSQL cases. Typecheck and strict OpenSpec passed. The language helper checked 31 files with zero findings. Complete release qualification remains pending. The foundation does not implement the complete service, user and project catalogs, or persistent production Compose stack.

The first complete staged suite failed with 7,276 passes, one skip, and 131 failures. Focused reproduction found a missing pinned sandbox executable in the isolated checkout. The normal preparation script built it, and focused sandbox tests passed. Later complete runs were interrupted when the owner required this immediate design correction and review checkpoint. Those runs are not passes. No successful full coverage or complete hook run is claimed.

No commit, push, deployment, external publication, GitHub Actions, paid inference, or external messages occurred at this checkpoint. The release gate remains blocked by pending product scenarios.

## Public review boundary

The repository is public. Copied reference source, detailed sibling inventories, and raw comparison logs remain in ignored local records. The public inventory contains counts only. Private billing schemas, user knowledge, credentials, and machine paths are excluded from this review. No billable provider call or deployment is part of this publication. GitHub Actions must remain disabled. The user requested a public WIP checkpoint with hooks skipped. The offline suite was stopped on that instruction. Full tests and coverage did not pass. This branch is for review only.
