# Titan network membership and authority

## Missing scope

The previous plan coordinated people and harnesses through one Titan workspace. It did not define independent Titans joining networks or exchanging graph contributions. A remote executor alone does not meet that requirement.

Local Titans can now join hosted networks while retaining private work and storage. Hosted Titans can join other hosted networks and form nested organizations. Each shared scope has an agreed owner. The designated hosted parent has priority for that admitted organizational scope. It cannot expand a member's private grants.

This revision changes the same OpenSpec change. It does not implement a network or change the local application stack.

## Authority and consensus

An installation identity names one independent Titan. A replica belongs to one shared authority service. These are different roles. Joining a network does not make an installation a voter or permit it to elect itself coordinator.

The owner records delegation, parent scope, grants, protocol compatibility, and the current authority term. A term identifies an owner generation. Hosted peers agree a shared owner before committing work. Reject hierarchy cycles and conflicting owners. Multiple memberships remain possible when their authority domains do not conflict.

Raft provides replicated-log consensus, leader election, and safe voter membership transitions under its stated fault assumptions. Its availability depends on a communicating majority. It does not prove that independent peers tell the truth. These properties come from the [original Raft paper](https://raft.github.io/raft.pdf), checked on 2026-12-03.

The design therefore places a mature quorum protocol inside a replicated authority domain. It does not place every intermittently connected laptop in one global voter set. The exact component remains part of the runtime and delivery assessment. The implementation must connect authority succession to PostgreSQL transaction fencing. A detached leader lock is insufficient evidence of safe commits.

During quorum loss, shared acceptance and new commitments stop. Members can keep private work available and retain bounded pending contributions. Expired shared leases cannot renew themselves. Reconnect reconciles effects, grants, budgets, policy revisions, and ownership before accepting delayed results.

## Graph exchange and trust

Share selected nodes, edges, source spans, derivations, and permitted evidence through graph projections. Preserve origin identity, revision, rights, and source lineage. A receiver applies its own ingestion policy. A copied claim cannot become independent corroboration by passing through another Titan.

Durable events, duplicate detection, revision guards, cursors, and snapshots make exchange restartable. Concurrent incompatible changes remain disputes. Source synchronization does not require receivers to adopt identical trust verdicts.

Retractions and sharing withdrawal propagate invalidation to dependent claims and work. A disconnected peer remains stale until it reconciles. Revocation prevents further disclosure and trusted network use under the removed grant. It cannot prove deletion of bytes already disclosed to a hostile peer. The dashboard must show that limit and outstanding acknowledgements.

## Complete delivery boundary

The new lifecycle includes joining, admission, graph contributions, shared work, calibration, steering, departure, key rotation, and authority transfer. Every operation requires MCP, API, installed SDK, dashboard, and scoped OpenTelemetry coverage.

Formal work covers unique authority, hierarchy cycles, obsolete terms, partition refusal, budgets, grants, and graph invalidation. Retain failing variants and evidence bound to executable admission guards. Docker acceptance must cross independent local and hosted installations. Include nested organizations, malformed peers, quorum loss, partitions, retraction, upgrade, and recovery. Generate the guides from passing journeys.

The complete reference inventory and equal-scope language assessment now include federation and its full resource costs. No language candidate can omit the network layer. Actual Mac, Windows, Linux, and live qualification results remain separate release evidence.

## Verification record

This revision adds one capability, twelve requirements, twenty-four scenarios, and fourteen pending tasks. The complete plan has 26 capabilities, 152 requirements, 305 scenarios, and 181 pending tasks in 27 groups. These counts come from the specification and acceptance-map audit.

Observed planning checks:

- Strict OpenSpec validation passed.
- The specification checker checked 82 files with zero language findings and no structural errors.
- The documentation checker checked 100 files with zero findings.
- The explicit plain-language check checked nine files with zero findings.
- Markdown links and heading targets passed.
- Spelling checked 1,968 files with zero issues after the word changes. Formatting and whitespace checks passed.
- Every scenario has one valid pending acceptance entry. Earlier requirement and scenario names remain present.
- The Git index and unrelated tracked changes match their recorded baseline.

The first map check rejected new stage and test-level labels. Those rows now use the existing allowed values, and the complete specification check passed. The first spelling check found two terms; they were replaced with plain words.

A manual read checked authority boundaries, offline behavior, graph lineage, and qualification limits. These planning checks do not certify complete ISO or Simplified Technical English compliance. The normal local commit hook completed all required checks. The existing offline suite reported 7,341 passed, one skipped, and zero failed. Coverage checked 499 product sources with zero gaps. The commit-message policy also passed. The full log is retained at `/tmp/titan-v2-federation-hook.log`.

The final Markdown review clarified contributor signatures, source digests, received retractions, and the database-merging exclusion. Its amendment uses the normal documentation checks. No hook or receipt was changed manually. The existing suite verifies retained code behavior; it does not demonstrate the proposed federation runtime. Network implementation, formal results, generated user guides, and actual host qualification remain pending. The earlier local planning commit retains its own verification record.
