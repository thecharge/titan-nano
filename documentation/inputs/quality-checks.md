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

{{results}}
