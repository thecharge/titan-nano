# Planned turns and Titan arbitration

## Purpose and scope

This revision keeps every earlier requirement in the same v2 change. It adds planned demands, persona turns, structured requests, independent falsification, correction, and Titan as the arbiter. The reader can trace the requested behavior to requirements, implementation tasks, and pending acceptance cases.

## Required delivery flow

1. Capture the demand, specification, priority, expected outcome, and acceptance rules.
2. Agree a versioned turn graph with dependencies, persona duties, authority, budgets, and stop conditions.
3. Dispatch admitted turns to people or local and remote harnesses.
4. Retain scoped requests and checked responses; resume each waiting parent at most once per accepted response.
5. Build and retain a candidate with its exact digest and evidence.
6. Assign an independent challenger to reproduce checks and attempt refutation.
7. Correct defects and repeat every affected check and challenge within the declared limits.
8. Let Titan check current evidence and record advance, correction, block, cancellation, or acceptance with reasons.
9. Produce the delivery packet and complete separately authorized publication and deployed verification.

Every step has MCP and installed SDK operations, usable dashboard controls, durable records, and linked OpenTelemetry. People can inspect blockers, answer requests, challenge decisions, pause work, and propose revisions under their grants. A scope change creates a new agreement and affects existing approvals. A failed gate stays failed until new checked evidence resolves it.

## Existing behavior inspected

The existing [helper-turn runner](https://github.com/thecharge/titan-nano/blob/61ad7621/packages/runner/src/helper-turns.ts) resolves requests only to known workflow personas. It retains origin, helper identity, question, and request identifiers. It checks expiry and keeps an already retained answer after a competing response.

The existing [phase runner](https://github.com/thecharge/titan-nano/blob/61ad7621/packages/runner/src/phases.ts) distinguishes request-bearing output from completed output and retains checkpoints. It uses execution identity and configured turn limits. These source observations guide migration; they are not proof that the proposed distributed protocol exists.

## New specification and tasks

The `titan-turn-arbitration` capability defines eight requirements with two scenarios each. Tasks 25.1 through 25.8 cover their implementation and acceptance. The acceptance map assigns every scenario to a task. The formal-core requirement also includes turn, request, persona, evidence, and arbitration models.

Titan decides whether agreed gates pass. It does not derive truth from agent consensus. Bounded formal checks retain their assumptions. Statistical language checks retain calibration limits. Human review cannot silently mark a mandatory failed check as passed. Publication still needs its own authority.

## Verification and delivery boundary

The complete change contains 24 capabilities, 131 requirements, 263 scenarios, and 155 pending implementation tasks. The revision added eight requirements, sixteen scenarios, and eight tasks. All previous requirement and scenario names remain present. Every scenario has one pending acceptance-map entry with a valid task owner.

Observed checks:

- Strict OpenSpec validation passed; all four planning artifacts are complete.
- The specification checker checked 80 files with zero findings and reported no structural errors.
- The documentation checker checked 98 files with zero findings.
- The separate plain-language check checked three files with zero findings.
- Spelling checked 37 files with zero issues after replacing one rejected phrase.
- Markdown links and heading targets passed. Formatting and tracked whitespace checks passed.
- All 38 files within the change passed the trailing-whitespace audit.
- The Git index and unrelated tracked changes match the baseline from before this revision.

A manual read checked terminology, request resumption, independent review, correction, arbitration, and delivery boundaries. These checks do not certify complete ISO or Simplified Technical English compliance. They do not execute the proposed system. All implementation tasks remain pending. This revision changes planning documents only. It does not change the local runtime, select a backend language, implement the arbiter, publish a package, or deploy a service.

The later [extension revision](extensions-and-integrations.md) adds independent plugins, scoped qualification, and the initial provider adapters without removing this turn protocol.
