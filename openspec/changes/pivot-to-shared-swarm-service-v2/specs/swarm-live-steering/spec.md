## ADDED Requirements

### Requirement: Live multiplayer calibration and recalibration

Titan SHALL provide scoped alignment and calibration sessions for people, harnesses, and swarms before and during work. Recalibration SHALL create a new agreement revision and identify affected assignments, evaluations, approvals, and evidence.

#### Scenario: Recalibrate active swarm

- **WHEN** a person and permitted harness revise the objective during an active campaign
- **THEN** Titan records the new agreement, affected work, required approvals, and explicit transition from the old revision

#### Scenario: Calibration silently replaces evidence

- **WHEN** a participant changes acceptance rules or evaluator settings while retaining old passing verdicts
- **THEN** Titan rejects the stale acceptance and requires reassessment under the changed agreement

### Requirement: Explicit harness and swarm steering

The MCP and dashboard SHALL offer steer, pause, resume, stop, redirect, change-priority, reassign, and request-review operations for tasks, harnesses, workflows, and swarms. Directives SHALL retain issuer, scope, expected revision, reason, authority, and durable identity.

#### Scenario: Redirect a permitted workflow

- **WHEN** an authorized user changes the next steps of a running workflow through its dashboard
- **THEN** the same MCP records the directive and shows requested, acknowledged, and applied states

#### Scenario: Competing steering directives

- **WHEN** two participants issue conflicting directives against the same expected revision
- **THEN** Titan refuses the conflicting change without losing the accepted directive or inventing executor acknowledgement

### Requirement: Safe steering of active attempts

Steering SHALL pin new plan revisions and reconcile active leases, budgets, repository effects, and checkpoints before replacement dispatch. Offline harnesses SHALL receive retained directives on reconnect and SHALL NOT commit superseded work as current.

#### Scenario: Steer disconnected harness

- **WHEN** a task is redirected while its executor is disconnected
- **THEN** Titan retains the directive, marks the active effect uncertain, and fences stale results before safe reassignment

#### Scenario: Paused external effect uncertain

- **WHEN** a pause arrives after an external action whose completion is unknown
- **THEN** Titan shows requested pause and unresolved effects rather than claiming that the action stopped

### Requirement: Inspection explains work direction

The dashboard SHALL show plan and actual execution, participants, dependencies, directives, knowledge context, evidence, budget, calibration state, disagreements, and pending approvals for every workflow and swarm.

#### Scenario: Inspect why work changed

- **WHEN** a user opens a workflow after recalibration and redirection
- **THEN** the dashboard explains what changed, who directed it, affected attempts, and which evidence remains current

#### Scenario: Steering without authority

- **WHEN** a participant lacking a steering grant attempts to redirect another team's harness
- **THEN** the service denies the change and exposes no protected work details
