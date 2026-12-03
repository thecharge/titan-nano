## ADDED Requirements

### Requirement: Planned demand turns

Titan SHALL capture each demand as a versioned requested outcome linked to its problem, specification, priority, and acceptance rules. Before dispatch, Titan SHALL retain an agreed turn graph with dependencies, persona roles, required evidence, authority, budgets, and stop conditions. Changed scope requires a new plan revision and affected-work review.

#### Scenario: Dispatch from an agreed plan

- **WHEN** an authorized participant starts a ready demand
- **THEN** Titan dispatches only turns whose dependencies, grants, agreement, and reserved budgets pass the current admission checks

#### Scenario: Unplanned work request

- **WHEN** a harness requests work outside the pinned demand or turn graph
- **THEN** Titan blocks dispatch and records a proposed plan change for authorized review

### Requirement: Durable turn and request lifecycle

Titan SHALL record queued, ready, running, waiting, submitted, challenged, revising, accepted, blocked, cancelled, and failed turn states with permitted transitions. Structured requests SHALL retain their question, expected answer schema, scope, origin, parent turn, deadline, and designated responder. Titan SHALL resume a waiting turn only after a current authorized answer passes its checks.

#### Scenario: Helper answer resumes its parent

- **WHEN** a pinned helper persona answers a valid request while its parent waits
- **THEN** Titan retains the attributed answer and resumes the same parent attempt with its pinned context and remaining budget

#### Scenario: Expired or duplicate answer

- **WHEN** an expired request receives an answer or a completed request receives a retry
- **THEN** Titan rejects the expired answer and returns the retained result for an identical retry without another parent continuation

### Requirement: Pinned persona roles and independent challenge

Titan SHALL pin persona revisions, role duties, tools, grants, executor identity, and exposure history to each turn. The plan SHALL assign planning, building, falsification, integration, and review duties. Titan SHALL enforce the declared separation of author and challenger across local and distributed participants.

#### Scenario: Independent challenger assignment

- **WHEN** a builder submits a candidate for required falsification
- **THEN** Titan admits a challenger only after checking actual identity, prior exposure, and the pinned independence policy

#### Scenario: Persona rename bypass

- **WHEN** the candidate author requests the challenger role under another persona name
- **THEN** Titan refuses the assignment when it violates independence and records the conflict

### Requirement: Falsification and correction rounds

Titan SHALL bind challenges to exact candidate digests, claims, source evidence, test commands, proof results, and reproducible counterexamples. A changed candidate SHALL invalidate affected checks and return to the required challenge gates. Round limits SHALL stop work visibly; exhausting retries cannot convert unresolved challenges into acceptance.

#### Scenario: Refutation followed by correction

- **WHEN** a challenger reproduces a failed claim and the builder submits a corrected candidate
- **THEN** Titan retains both revisions and requires fresh affected checks and independent challenge before a new acceptance decision

#### Scenario: Round budget exhausted

- **WHEN** a mandatory challenge remains unresolved when its declared turn or resource limit expires
- **THEN** Titan marks the demand blocked or failed under the pinned policy and exposes escalation without accepting the candidate

### Requirement: Titan arbitration under current evidence

Titan SHALL own authoritative turn and demand decisions through the shared service. Each decision SHALL check current candidate, plan, policy, evidence, authority, and revision conditions atomically. Titan SHALL record advance, return for correction, block, cancel, or accept with reasons and missing evidence. Agent opinions cannot override failed mandatory checks.

#### Scenario: Competing acceptance decisions

- **WHEN** two replicas attempt decisions while the candidate or agreement changes
- **THEN** only the decision with current revisions commits and the other receives a conflict with no accepted stale candidate

#### Scenario: Majority seeks to bypass a gate

- **WHEN** participants agree to accept a candidate with a failed mandatory test or proof
- **THEN** Titan refuses acceptance, retains the failed evidence, and explains the blocking rule

### Requirement: Human review and bounded recovery

Titan SHALL let authorized people inspect, challenge, pause, revise, and escalate arbitration through the same revision and authority checks. Recalibration SHALL retain prior decisions and invalidate affected approvals. Recovery SHALL reconcile requests, leases, budgets, and external effects before resuming; stale attempts cannot submit current results.

#### Scenario: Review changes acceptance policy

- **WHEN** an authorized person revises the agreement after challenging an arbitration decision
- **THEN** Titan retains the earlier decision, reports affected work, and requires new checks against the revised agreement

#### Scenario: Restart with a waiting request

- **WHEN** the service restarts while a parent waits and a helper lease has expired
- **THEN** Titan restores the waiting state, fences the expired attempt, and resumes only from a valid current response

### Requirement: Defined delivery packet and release gates

Titan SHALL require a delivery packet linking the accepted demand, plan, specification, candidate digest, persona turns, challenges, corrections, proofs, test results, generated documentation, and known limits. Acceptance, publication authorization, publication completion, and deployed verification SHALL remain distinct recorded states. Missing evidence or external authority blocks the affected delivery step.

#### Scenario: Accepted candidate awaits release authority

- **WHEN** all candidate gates pass but external publication has no authorization
- **THEN** Titan records acceptance and pending publication authority without publishing or claiming deployment

#### Scenario: Incomplete delivery packet

- **WHEN** a required host acceptance result or generated document is missing
- **THEN** Titan reports the missing evidence and refuses the complete-delivery gate

### Requirement: Complete turn controls and acceptance journey

Titan SHALL expose demand plans, persona assignments, requests, turn history, challenges, decision reasons, and delivery gates through MCP, the installed SDK, and usable dashboard controls. The complete Docker acceptance journey SHALL include human and harness participation, falsification, correction, waiting, recovery, arbitration, and generated documentation. OpenTelemetry SHALL link each stage without replacing durable evidence.

#### Scenario: Complete multiplayer turn journey

- **WHEN** people and local and remote harnesses execute a demand through the packaged clients
- **THEN** the journey proves planning, helper requests, independent refutation, correction, restart recovery, Titan arbitration, and authorized delivery with linked telemetry and generated guides

#### Scenario: Inspect and steer a blocked turn

- **WHEN** an authorized person opens a blocked demand in the dashboard
- **THEN** the person can inspect the blocking evidence and request a checked correction or plan revision through the same service operations
