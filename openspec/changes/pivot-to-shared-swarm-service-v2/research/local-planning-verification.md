# Local planning commit verification

## Scope and preservation

The owner requested a local OpenSpec commit and a full delivery list. The verified local branch is `docs/titan-v2-openspec-verified`. Its parent is `61ad7621`. The isolated clone contains the single v2 change, project planning guidance, and the matching spelling entries for the blog name.

The original index includes unrelated runtime and test changes. Those files remain outside this commit. Hash checks confirmed that the original staged and tracked working changes stayed unchanged. No push, provider write, deployment, or GitHub Actions run was requested or performed.

## Isolated test environment

The committed baseline pins Bun 1.3.10. The isolated worktree uses that version and a frozen-lockfile dependency install. The prepared offline image is `localhost/titan/offline-tests:2589226a58e4984deefa`. Tests run without external network access under the existing container and coverage rules.

The initial cache preparation copied the test model but omitted the separately prepared script sandbox. This was an environment setup error. It did not establish a defect in the proposed extension or turn contracts.

## First commit attempt

All non-test snapshot gates passed, including type checks, policy, spelling, package boundaries, specifications, documentation, and links. The offline suite reported 7,211 passed, one skipped, and 130 failed across 7,342 tests. It also reported coverage gaps. The hook refused the commit. This was a failed verification run, not accepted delivery evidence.

## Sandbox prerequisite repair

The isolated cache lacked `sandlock`. The existing prepared binary was copied after comparing its pinned patch and component inventory with this baseline. The copied binary digest matches the prepared source binary. Its original build provenance was preserved. No source code, permission boundary, coverage rule, or hook was changed.

The focused script-sandbox suite then reported 59 passed and zero failed across one file. Its overall command still exited nonzero because partial selection does not satisfy whole-product coverage. That focused result establishes only the tested sandbox behavior.

## Second full run and receipt failure

The complete retry reported 7,341 passed, one skipped, and zero failed across 7,342 tests. Coverage checked 499 product sources with zero gaps. All non-test snapshot gates also passed. The hook then failed while creating its receipt, so no commit was created.

The existing receipt writer uses `.git/titan-verified` below the checkout root. Linked worktrees use a `.git` file. That path cannot contain the receipt directory. This is a workflow limitation in the existing hook, separate from the proposed v2 product.

The commit moved to a regular isolated clone with a `.git` directory. It reuses the same prepared dependencies and source artifacts. No hook source was changed and no receipt was created manually. The normal hooks run again in that checkout. The complete second-run output is retained at `/tmp/titan-v2-openspec-commit-hook.log`.

## Final local verification

The regular clone completed the normal snapshot gate. The suite reported 7,341 passed, one skipped, and zero failed across 7,342 tests. Coverage checked 499 product sources with zero gaps. All required non-test snapshot gates passed. The full log is retained at `/tmp/titan-v2-openspec-local-hook.log`.

The message hook then required the repository's declaration for files written outside a Titan run. The first declaration exceeded the message line limit. The corrected declaration names each changed file on a checked line. The unchanged snapshot reused the hook's own verified-tree receipt. The message hook passed and Git created the local commit.

The final evidence note is a documentation-only amendment under the normal hooks. No check, hook, or permission boundary was bypassed. The existing linked-worktree receipt limitation remains; the regular clone avoided it without a source change.

At this planning commit, the v2 plan had 25 capabilities, 140 requirements, 281 scenarios, and 167 pending implementation tasks. Local legacy verification cannot establish that the proposed v2 product is implemented or qualified.
