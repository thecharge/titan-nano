# Check code and tests

Titan applies its code rules to product code, tests, and delivery scripts. A passing inventory check means the required jobs exist. It does not mean every product requirement has passed.

## Run the checks

Use the pinned Bun version from package.json. Start the isolated PostgreSQL test database before database tests.

```sh
bun run hooks:install
bun run check:structure
bun run check:quality
bun run check:qa
bun run test
```

The structure check enforces file names, declaration names, and two nested control levels. The quality check measures function size, decision paths, and repeated code. Both checks scan apps, packages, testing, and tooling/scripts. The QA plan lists each required test layer, its commands, its test files, and its current limits. A missing layer, command, or test file fails the plan check.

## Commit and push

The pre-commit hook formats code and documents, refreshes checked README outputs, and checks the staged Git tree. A failed job stops the hook. The commit message passes secret scanning and Conventional Commits checks. The pre-push hook checks outgoing revision snapshots. Intermediate revisions receive secret and message scans. Each outgoing tip receives the required verification jobs.

The preparation script stages each checked output before the snapshot starts. It selects only staged files for formatting. It refuses selected files with unstaged edits and refuses links. README generation stages only its declared output files after its scenarios pass. Files outside that selection stay unchanged. Failed formatting does not stage its output.

Both hooks use the commands in packages/constants/src/hooks.ts. The layer plan lives in packages/constants/src/qa.ts. Its schema lives in packages/types/src/quality.ts. The checker lives in tooling/scripts/check-qa.ts. Add a test and its command there when adding a layer. Keep positive and negative fixtures with each checker. Do not remove a failing test or increase a limit to pass.

## Reuse a passing check

The hook receipt binds the full Git tree, check scope, host, architecture, and runtime identity. A matching receipt lasts 24 hours. Any source change creates a different tree and requires new checks. A changed runtime or expired receipt also requires new checks. Secret scans run again even when a receipt matches. This lets a push reuse the same passing commit checks. Document-only changes still run static checks and README generation tests. They do not run the full product suite. Product changes run the complete offline suite and its coverage gate.

## Run checks during autonomous work

Run the named commands before requesting review. Run bun run check:staged after staging the intended files. That command uses the same snapshot verifier as the commit hook. It does not commit or push. Keep failed output and fix the cause. Record the checked tree and actual results with the work. Titan run records must distinguish running checks, failed checks, and accepted work. The repository gate does not establish a native Titan automation runner or full delivery.

## Read test layers

Property tests check rules across generated inputs. Fuzz tests send malformed inputs with a retained seed. Metamorphic tests change input form while keeping meaning. Differential tests compare clients for the same operation. Monkey tests use seeded operation sequences. Chaos tests inject faults and check recovery. Formal proofs state their assumptions. A proof for leases does not prove the entire server. A mutation counts as killed only when a test assertion detects it. A timeout or runtime error never counts as a kill. A mutation test that launches a declared child fixture bundles that fixture with the same changed source. It must not launch unchanged repository code. Both parent and child baselines must pass. Performance, memory, security, accessibility, and SQL checks retain the limits shown below.

## Test results

Producer: `quality-checks`.

The public structure, quality, and QA inventory commands passed. This producer checks the plan and public commands. It does not run every listed scenario.

| Layer         | Tests                                                                                                            | Limits                                                                                                    |
| ------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| formatting    | `testing/unit/policy/gates.test.ts`                                                                              | Biome and dprint check owned source and documents.                                                        |
| naming        | `testing/unit/policy/structure.test.ts`                                                                          | File and declaration naming checks; semantic naming still needs review.                                   |
| depth         | `testing/unit/policy/structure.test.ts`, `testing/unit/policy/quality.test.ts`                                   | Two control levels and measured function limits include tests and tooling.                                |
| performance   | `testing/e2e/server/dashboard-performance.test.ts`                                                               | Browser editing bounds only; whole server workload qualification remains open.                            |
| memory        | `testing/e2e/server/dashboard-performance.test.ts`                                                               | Retained browser heap and node growth only; server memory qualification remains open.                     |
| integration   | `testing/integration/server/pipeline.test.ts`                                                                    | Real server and PostgreSQL boundary checks.                                                               |
| e2e           | `testing/e2e/server/installed-sdk.test.ts`, `testing/e2e/server/native-clients.test.ts`                          | Installed clients and protocol paths; native model decisions remain separate.                             |
| security      | `testing/unit/policy/sast.test.ts`, `testing/e2e/server/auth.test.ts`, `testing/e2e/server/item-privacy.test.ts` | AST SAST rules (CWE-78/79/89/95/295/327), fresh secret scans, strict boundaries, and scoped access tests. |
| knowledge     | `testing/e2e/server/skill-boundaries.test.ts`, `testing/e2e/server/builtin-skills.test.ts`                       | Checked skill discovery and instruction limits; ingestion trust remains open.                             |
| mutation      | `testing/e2e/commands/mutation.test.ts`                                                                          | Selected source mutations require assertion failures; timeouts never count as kills.                      |
| behavior      | `testing/e2e/server/runs.test.ts`                                                                                | Current workflow state and ownership behavior; host execution remains open.                               |
| property      | `testing/integration/server/adversarial.test.ts`                                                                 | Seeded request replay and saved-record invariants.                                                        |
| chaos         | `testing/integration/server/cancellation-faults.test.ts`                                                         | Injected local transport failures and recovery; distributed chaos remains open.                           |
| fuzz          | `testing/integration/server/adversarial.test.ts`                                                                 | Bounded seeded malformed public requests with retained seeds.                                             |
| differential  | `testing/e2e/server/contracts.test.ts`, `testing/e2e/server/project-accounts.test.ts`                            | Same contracts and project access across API, MCP and SDK.                                                |
| metamorphic   | `testing/integration/server/adversarial.test.ts`                                                                 | Whitespace and object key order preserve saved meaning and retry behavior.                                |
| monkey        | `testing/integration/server/adversarial.test.ts`                                                                 | Seeded valid and invalid operation sequences with state checks; random browser actions remain open.       |
| requirements  | `testing/unit/policy/documents.test.ts`                                                                          | Scenario and task mapping; pending acceptance blocks release.                                             |
| falsification | `testing/e2e/commands/mutation.test.ts`, `testing/e2e/commands/formal.test.ts`                                   | Changed source rules and broken proof variants; independent product review remains open.                  |
| crash         | `testing/integration/catalog/migration-process.test.ts`                                                          | Actual stopped migration processes and restart checks.                                                    |
| formal        | `testing/e2e/commands/formal.test.ts`                                                                            | Source-bound lease proof only; broader models remain open.                                                |
| regression    | `testing/integration/catalog/postgres-pipeline.test.ts`                                                          | Prepared query reply regression plus the complete offline test inventory.                                 |
| accessibility | `testing/e2e/server/accessibility.test.ts`                                                                       | Selected automated axe and keyboard cases; complete manual review remains open.                           |
| sql           | `testing/integration/catalog/project-races.test.ts`, `testing/integration/catalog/migrations.test.ts`            | Real PostgreSQL migrations, isolation and conflicts; query plan budgets remain open.                      |

The full hook plan contains 27 commands.

Runtime: Bun 1.4.5.

Input SHA-256: `94bb65b668d15e42492ed2c3b5bc6218aba72fb43887e940bb64b2d3a6b0856c`.

This output remains staged. The complete documentation gate has not passed.
