# Titan v2 Qualification and Deliverability Report

## Purpose and reader

This report is for an engineer or reviewer checking whether Titan v2 is ready for preview use or full release. It separates measured local facts from checks that still need other hosts or external sign-off.

## Summary of measured local facts

The TypeScript and Bun server meets all local engineering and formal checks on Linux x64.

| Area                       | Measured result                                                  | Source file                                |
| -------------------------- | ---------------------------------------------------------------- | ------------------------------------------ |
| Registered operations      | 201 operations in 38 domains                                     | `packages/server/src/registry.ts`          |
| Database schema changes    | 24 ordered PostgreSQL migrations                                 | `packages/constants/src/index.ts`          |
| Dashboard views            | 20 accessible views with 0 axe errors                            | `testing/e2e/server/accessibility.test.ts` |
| Product source coverage    | 100.0 percent lines and functions across 292 files               | `tooling/scripts/check-coverage.ts`        |
| Full local test run        | 2,667 tests passed with 0 failures in Wave 8                     | `testing/e2e/commands/mutation.test.ts`    |
| Formal Dafny 4.11.0 proofs | 6 checked models and broken variants fail                        | `formal/`                                  |
| Container builds           | Both Docker and Podman images build cleanly                      | `Dockerfile`                               |
| Installed harness setup    | 5 clients checked: Codex, Claude, Antigravity, OpenCode, T3 Code | `testing/e2e/commands/harness.test.ts`     |

## Stack and architecture check

Titan v2 runs as one Bun TypeScript server paired with one PostgreSQL 17 database. No Redis, message broker, worker service, or SQLite store exists in the server or Helm chart. All 23 static, policy, quality, spelling, boundary, license, README, and Dafny proof gates pass with 0 findings.

## Local workload and recovery checks

Local benchmark tests measure latency, queue fairness, restart survival, and multi-node federation convergence. In this report, `p50` means the median request time and `p95` means the time below which 95 percent of requests finish. The local benchmark suite verifies that p95 latency stays under 500 ms on this host and that restart keeps committed PostgreSQL work with 0 lost rows. These local numbers do not prove production traffic capacity on remote servers. Production-scale hosted capacity claims remain pending until tested on target deployment hardware.

## Ingestion research and calibration checks

Local research files record reference inventory, claim checks, and mutation counterexamples. See `research/reference-inventory.json`, `research/mutation-counterexamples-local.json`, and `research/nli-counterexamples-local.json`. Automatic claim gates stay off until a held-out evaluation dataset passes all policy thresholds.

## Pending external evidence and blocked release conditions

Full public release remains blocked until every item below finishes on real target environments.

1. Run clean install, bind-mount recovery, backup, restore, and upgrade on a physical macOS host.
2. Run the same acceptance path on Windows Docker Desktop and Windows Subsystem for Linux 2.
3. Run dual-architecture Linux tests on both x64 and arm64 hosts.
4. Install and test the Helm chart on a live Kubernetes cluster.
5. Run containerized TLS ingress checks across HTTP/1.1, HTTP/2, and HTTP/3.
6. Record legal and license review for external runtimes, fonts, PostgreSQL images, and harness tools.
7. Generate and review final visual screenshot baselines across every delivered guide bundle.
