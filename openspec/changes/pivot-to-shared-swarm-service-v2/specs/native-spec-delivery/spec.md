## ADDED Requirements

### Requirement: Native specification lifecycle

Titan SHALL provide specification creation, reading, search, editing, review, approval, supersession, and archival through the same MCP. Each specification SHALL retain immutable revisions, acceptance criteria, ownership, and decisions.

#### Scenario: Specify a problem inside Titan

- **WHEN** a person creates and approves a problem specification entirely through MCP
- **THEN** Titan retains the agreed revision and acceptance criteria without invoking OpenSpec or another planning tool

#### Scenario: Conflicting specification edit

- **WHEN** two participants edit the same expected specification revision
- **THEN** one conflicting update is refused without losing the other participant's changes

### Requirement: Requirement to operation traceability

Titan SHALL link specification revisions to designs, tasks, repository candidates, tests, proofs, challenges, acceptance decisions, releases, and incidents. Changed inputs SHALL invalidate affected approvals and evidence.

#### Scenario: Trace an accepted change

- **WHEN** a reviewer inspects an accepted requirement
- **THEN** Titan returns its exact implemented revision, checks, proof scope, challenge evidence, and release links

#### Scenario: Changed acceptance rule

- **WHEN** an owner changes an acceptance criterion after a task passed
- **THEN** the earlier result remains historical and cannot satisfy the revised criterion without reassessment

### Requirement: Native priorities and backlog

Titan SHALL manage backlog entries with rank, priority rationale, owner, dependencies, readiness, risk, and acceptance conditions. Reordering SHALL use expected revisions and retain an audit event.

#### Scenario: Prioritize ready work

- **WHEN** an authorized planner changes a ready backlog entry's priority
- **THEN** the scheduler observes the new order and retains the author, reason, and earlier order

#### Scenario: Blocked high priority item

- **WHEN** the highest ranked entry has an unresolved dependency or missing grant
- **THEN** dispatch preserves its blocked state instead of ignoring the dependency or expanding authority

### Requirement: Bounded work planning

Titan SHALL decompose approved specifications into bounded tasks, dependency graphs, and workflow assignments under declared work limits. Plans SHALL pin persona, skill, specification, and acceptance revisions.

#### Scenario: Plan from a native specification

- **WHEN** a team approves a specification and selects a workflow
- **THEN** Titan creates linked tasks with pinned inputs and dispatches only work inside current limits

#### Scenario: Priority changes active work

- **WHEN** a planner moves another entry above a running task
- **THEN** Titan retains that active attempt until an explicit cancellation or completion rather than silently abandoning it

### Requirement: Evidence bound continuous delivery

Titan SHALL prepare immutable release candidates through its native lifecycle with source, package, image, test, proof, migration, document, and approval evidence. Publishing or deployment SHALL require recorded authorization.

#### Scenario: Prepare a complete release

- **WHEN** an integrated change passes every required gate
- **THEN** Titan records an eligible candidate with exact artifacts and the required release authorization state

#### Scenario: Missing release evidence

- **WHEN** a candidate lacks a required proof or generated document result
- **THEN** Titan blocks promotion despite successful compilation or task completion

### Requirement: Native continuous operations

Titan SHALL manage health checks, incidents, operational changes, backup, restore, upgrades, and rollback through scoped MCP operations. Failures SHALL create linked prioritized backlog work with retained ownership and recovery evidence.

#### Scenario: Incident becomes backlog work

- **WHEN** an operational check detects a failed deployment
- **THEN** Titan records the incident, creates linked recovery work, and retains the authorized rollback result

#### Scenario: Unconfirmed recovery

- **WHEN** an executor disconnects during restore before confirming its outcome
- **THEN** Titan records an uncertain operation and cannot close the incident as recovered

### Requirement: Independent lifecycle operation

Titan SHALL complete its specification-to-operations lifecycle without an OpenSpec installation, sibling checkout, or external planning service. Optional imports and exports SHALL preserve native identities and evidence links.

#### Scenario: Fresh self sufficient installation

- **WHEN** a clean Docker installation has no external planning tools or sibling repositories
- **THEN** a person and harness complete specification, backlog, delivery, and incident recovery using Titan alone

#### Scenario: Unavailable optional planning integration

- **WHEN** an optional specification exporter is unavailable
- **THEN** native planning and permitted work continue without losing specifications or bypassing acceptance

### Requirement: Starter content follows user choices

Cold installation SHALL seed native specification, backlog, delivery, challenge, and operations workflows with their skills, personas, scripts, templates, recipes, and knowledge. Seed records SHALL have stable identities and versioned manifests. Normal startup and upgrades SHALL preserve user removals and edits. Hard reset SHALL require explicit scope, show its effects, and reseed that scope after the checked reset.

#### Scenario: Install and remove starter content

- **WHEN** a new installation starts and a person then removes a starter workflow
- **THEN** Titan offers the initial native lifecycle and does not recreate the removed workflow during later startup or upgrade

#### Scenario: Edit and hard reset starter content

- **WHEN** a person edits a starter, upgrades Titan, and later completes a checked hard reset
- **THEN** the upgrade preserves the edit and the reset restores the current starter manifest within the confirmed scope

#### Scenario: Interrupted seed migration

- **WHEN** installation or a seed migration stops before committing
- **THEN** restart resumes without duplicate items, lost removals, or a partially accepted seed version
