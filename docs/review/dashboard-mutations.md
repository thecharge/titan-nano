# Check dashboard mutations

A mutation is an intentional source change that should make a test fail. These checks cover Markdown rendering, JSON highlighting, workflow diagrams, and the notice about host script execution.

Run the public command from the repository root:

```bash
bun run test:mutation
```

Each source group first runs its unchanged tests. It then builds a separate temporary test bundle for each source change. It keeps the working source unchanged. A failed build, test timeout, or hook timeout stops scoring. A runtime error before an assertion also stops scoring. Each mutation must cause a test assertion to fail.

At most two source groups run at once. Each group uses its own temporary folder and runs its mutations in order. A failure stops new groups from starting. The command waits for active groups to finish and remove their temporary files before it returns an error.

```mermaid
flowchart LR
  baseline[Run unchanged tests] --> build[Build an isolated mutation]
  build --> check[Run the same tests]
  check --> report[Write checked results]
```

The report is written to `.titan-delivery/documentation-stage/dashboard-mutation.json`. It records the source hash, baseline result, and each mutation result. The matching Markdown report sits beside it.

To repeat the command scenario and generate this guide, run:

```bash
bun test testing/e2e/commands/mutation.test.ts
```

In the dashboard, select **Documentation**, then **Check dashboard tests**. This guide remains staged until the complete documentation gate passes.

These checks do not prove source checks, formal proofs, adapters, or workflow execution. Separate run mutations check claim tokens, harness sessions, versions, current input access, and failed-task state. Complete formal and mutation coverage remains unfinished.

SDK stream mutations check repeated delivery, denied access, retry exhaustion, and a lost replay cursor. Their reports are `stream-mutation.json` and `stream-mutation.md` in the same private stage folder. The unchanged recovery tests run against real PostgreSQL before mutation scoring starts.

SDK close mutations check that a stopped request aborts before reader cleanup and that the reader lock is released. Their reports use the `sdk-close-mutation` name.

Shared request mutations check access before field checks, current roles, and stream access before cursor checks. Their reports use `pipeline-mutation` and `stream-access-mutation` names.

A GET discovery mutation moves query checks ahead of access and request limits. The same tests must catch this change. Its reports use the `discovery-access-mutation` name.

Request limit mutations check the shared call step, refusal when a window is full, and access to basic health checks. Their reports use `admission-dispatch-mutation` and `admission-store-mutation` names. Saved database checks also catch a future version that a fixed read limit would hide.

The command also checks two broken membership rules. One ignores a saved member version. The other ignores an account reserved for another member.

Four account issuer, audience, local owner, and proved owner mutations exercise the sign-in checks.

Three request access mutations check saved sign-in versions, current account links, and changes during an active write. Their tests use real PostgreSQL transactions. The tests pause a write and check which database process blocks a settings change.

Six parallel work mutations check lazy starts, cleanup waits, and new work after failure. They also check that the first error survives. This includes errors with an empty value. A changed input list cannot add or replace queued work.

Seven documentation mutations check source, output, and image hashes. They also check that no registered guide is skipped and the total size stays within its limit. Image checks must use the registered guide for that image.

Five item writer mutations check sharing, knowledge ownership, removed grants, repeated writes, and locks during access changes. Two telemetry index mutations remove the workspace index or move its workspace field behind its sequence.

Nine project mutations check private space, the current item project, reader writes, run ownership, and the active connection limit. They also check context scope, history identity, and selected projects for creation and writes.

Eleven artifact mutations check received and saved checksums, byte limits, bounded writes, and source buffer copies. They also check exclusive creation, read-only access, and symbolic and hard link refusal.

Five run mutations check unique input limits, nested inputs, the visible page size, and the next page. Their reports use the `run-input-mutation` and `run-paging-mutation` names.

The complete command runs every registered mutation. You can run these groups separately:

```bash
bun run test:mutation base
bun run test:mutation request-access
bun run test:mutation parallel-work
bun run test:mutation documentation-package
bun run test:mutation item-writers
bun run test:mutation telemetry-index
bun run test:mutation project-spaces
bun run test:mutation artifact-storage
bun run test:mutation run-boundaries
bun run test:mutation run-guards
```

The end-to-end producer checks every group. Each group retains its own command time limit. No build error or timeout counts as a killed mutation.

## Test results

Producer: `dashboard-mutations`.

The end-to-end command ran the unchanged renderer tests, then eight isolated source mutations. All eight mutations caused test assertion failures. No build error or timeout counted as a kill. Renderer SHA-256: `23ec08bb9c38492a56dd2d55b57b611b33f9ea3acd4842d6de2435050124ca8a`. 10 run guard mutations and 4 SDK stream recovery mutations caused assertion failures after passing unchanged tests. 5 template field, output limit, and escaping mutations caused assertion failures after passing unchanged tests. Four saved database change mutations also caused assertion failures after passing unchanged tests. Two SDK stream close mutations also caused assertion failures after passing unchanged tests. Three shared request and stream access mutations caused assertion failures after passing unchanged tests. A GET discovery query mutation also caused assertion failures after passing unchanged tests. Three shared request limit mutations caused assertion failures after passing unchanged tests. Two account issuer and audience mutations and two owner access mutations caused assertion failures after passing unchanged tests. Three request access mutations checked saved versions, current account links, and policy changes during an active write. Each caused assertion failures after passing unchanged tests. An unchanged test bundle can reuse a passing baseline with the exact same SHA-256 during this command. Every changed mutant still runs its own tests. At most two source groups ran at once, with separate temporary test files. Each group retained its passing baseline and every registered mutation. Six broken parallel work rules caused assertion failures. They checked eager starts, skipped cleanup waits, replaced errors, lost empty errors, new work after failure, and changed input lists. Seven broken documentation rules caused assertion failures. They checked guide input, output and image hashes, the complete producer list, the total size limit, and image guide mappings. Five broken item writer rules caused test failures after unchanged tests passed. They checked sharing, knowledge ownership, removed grants, repeated writes, and locking during revocation. Two broken telemetry index rules caused test failures after unchanged tests passed. They removed the index or moved the workspace behind the sequence. 26 artifact mutations checked checksums, byte limits, buffers, exclusive creation, read-only access, and link refusal. Each caused assertion failures after unchanged tests passed. Five run input and paging mutations checked unique input limits, nested inputs, visible page size, and the next page. Each caused assertion failures after unchanged tests passed. Separate command fixtures refused a failed baseline, a surviving mutation, a failed build, test and hook timeouts, and a runtime error before an assertion. None reported a killed mutation or changed its source file. Mutation checks for the full product remain unfinished.

Runtime: Bun 1.4.5.

Input SHA-256: `d3567abc353e0e8968ab36e9ad2b8ba258982db6f2f1a5821b7a513fe8b20af9`.

This output remains staged. The complete documentation gate has not passed.
