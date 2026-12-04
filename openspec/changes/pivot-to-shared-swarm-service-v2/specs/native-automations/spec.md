## ADDED Requirements

### Requirement: Versioned automation authoring

Titan SHALL provide an automation catalog with create, read, search, edit, copy, export, import, and archive operations. Each revision SHALL retain its author, purpose, input schema, action bindings, scope, and change history. Draft authoring SHALL remain available when an action toolchain is absent. Execution SHALL require checked targets and grants.

#### Scenario: Author and copy an automation

- **WHEN** an authorized author saves and copies a draft with a script action
- **THEN** Titan returns separate records with retained source history and no execution

#### Scenario: Edit an automation without changing a run

- **WHEN** an author changes a definition after a run starts
- **THEN** the run keeps its pinned definition and target revisions

#### Scenario: Refuse a stale automation edit

- **WHEN** two authors edit the same saved revision
- **THEN** Titan accepts one change and refuses the stale edit without losing history

#### Scenario: Refuse foreign automation access

- **WHEN** a person requests an automation outside their permitted workspace or private scope
- **THEN** Titan refuses reads, edits, search results, and export

### Requirement: Separate automation activation

Titan SHALL keep drafts, approved revisions, and active revisions distinct. New and imported automations SHALL start disabled. Activation SHALL show the target revisions, trigger sources, effective identity, allowed effects, and resource limits. Editing SHALL NOT silently activate a new revision. Enable and disable SHALL apply without restarting Titan.

#### Scenario: Activate a checked automation

- **WHEN** an owner enables an approved revision with declared grants and limits
- **THEN** Titan records the effective revision and accepts its permitted triggers without a restart

#### Scenario: Keep a revised draft inactive

- **WHEN** an author edits the draft of an active automation
- **THEN** Titan retains the earlier active revision until an authorized activation

#### Scenario: Refuse activation with a missing target

- **WHEN** an author enables a definition whose required script or harness capability is unavailable
- **THEN** Titan reports the missing capability and admits no live run

#### Scenario: Refuse activation by a reader

- **WHEN** a person with read access attempts to enable an automation
- **THEN** Titan refuses the change and keeps the previous state

### Requirement: Independent schedule authoring

Titan SHALL provide schedule records separate from automation definitions. Each schedule SHALL pin an approved automation revision and typed input. Schedule authoring SHALL include create, read, list, search, edit, preview, enable, disable, and archive. Schedules SHALL permit cron expressions, fixed intervals, and one-time dates. Each schedule SHALL have its own revision, time zone, missed-run policy, and enabled state.

#### Scenario: Attach two independent schedules

- **WHEN** an author creates morning and weekly schedules for one approved automation
- **THEN** Titan previews and controls each schedule without copying the automation

#### Scenario: Keep manual signals after schedule disable

- **WHEN** an owner disables a schedule while its automation remains active
- **THEN** Titan stops that schedule and continues accepting permitted manual signals

#### Scenario: Refuse stale schedule changes

- **WHEN** an author edits a schedule using an earlier saved revision
- **THEN** Titan refuses the change and retains the current schedule

#### Scenario: Refuse a schedule for an unready automation

- **WHEN** an author enables a schedule whose automation is disabled or unapproved
- **THEN** Titan reports the blocking state and creates no live occurrence

### Requirement: Explicit clock and cron rules

Titan SHALL publish its accepted cron syntax and time-zone rules. A time zone SHALL name the civil clock used for a schedule. UTC SHALL be the default. Preview SHALL show upcoming local times and corresponding UTC instants using the execution parser. Invalid expressions, invalid zones, and unsupported extensions SHALL fail before activation. Daylight-saving changes SHALL use a visible policy for missing and repeated local times.

#### Scenario: Preview a weekday cadence

- **WHEN** an author previews 0 9 * * 1-5 in UTC from a fixed clock
- **THEN** Titan lists only the matching weekday instants and the expression profile

#### Scenario: Preview a clock change

- **WHEN** an author previews a schedule across a daylight-saving transition
- **THEN** Titan shows skipped or repeated local times and the selected policy

#### Scenario: Refuse invalid calendar input

- **WHEN** an author saves an invalid cron field, time zone, interval, or one-time date
- **THEN** Titan shows a field error and leaves active schedules unchanged

#### Scenario: Refuse an unsupported cron extension

- **WHEN** an author submits seconds or a parser extension outside the declared profile
- **THEN** Titan refuses it rather than changing its meaning

### Requirement: Signals and external event triggers

Titan SHALL accept named signals through API, MCP, SDK, dashboard, native events, and registered integration adapters. A signal SHALL identify its source, event key, automation, input, and correlation. A correlation links related events and runs. Titan SHALL check source identity, grants, input schema, size, and trigger filters before admitting work. A repeated event key SHALL return the saved receipt. A changed payload under that key SHALL conflict.

#### Scenario: Accept a manual or integration signal

- **WHEN** an authorized caller sends valid input through a registered trigger
- **THEN** Titan returns a durable receipt and links the admitted run to the original event

#### Scenario: Repeat the same external event

- **WHEN** a checked adapter delivers the same event twice
- **THEN** Titan returns the saved receipt and admits one logical run

#### Scenario: Refuse a changed repeated event

- **WHEN** a caller repeats an event key with a different payload
- **THEN** Titan returns a conflict and leaves the earlier receipt unchanged

#### Scenario: Refuse a forged or excessive event

- **WHEN** an external caller sends a bad signature, forbidden source, invalid input, or excessive body
- **THEN** Titan refuses admission and records a redacted failure

### Requirement: Durable schedule admission

The single Titan server SHALL evaluate due schedules with bounded internal work and PostgreSQL state. Titan SHALL NOT require another scheduler container, host cron task, or worker service. Schedule occurrence identity, admitted run, next due time, and notification SHALL commit atomically. Database constraints and current ownership SHALL prevent duplicate admission. Restart recovery SHALL use retained state and the selected missed-run policy.

#### Scenario: Restart after admitting an occurrence

- **WHEN** Titan stops after committing a due occurrence but before notifying its executor
- **THEN** restart retains one logical run and recovers its pending notification

#### Scenario: Recover bounded missed occurrences

- **WHEN** Titan restarts after missing scheduled times under a limited catch-up policy
- **THEN** it admits only the permitted occurrences and records skipped or combined occurrences

#### Scenario: Stop before schedule commit

- **WHEN** storage fails before the occurrence transaction commits
- **THEN** no run or notification becomes visible and a retry can admit the occurrence once

#### Scenario: Reject obsolete schedule ownership

- **WHEN** a stale scheduler attempt or earlier federation authority tries to admit shared work
- **THEN** Titan refuses the commit under the current ownership rules

### Requirement: Script workflow and plugin actions

Automations SHALL invoke approved scripts, workflows, and registered action capabilities through their existing execution contracts. Bindings SHALL pin revisions, typed inputs, output mappings, personas, skills, and knowledge scope. Multi-step work SHALL use the workflow engine rather than a second automation step engine. Missing tools SHALL produce an explicit unavailable result. Plugins SHALL extend action types through versioned contracts without extra services.

#### Scenario: Invoke an approved script

- **WHEN** a valid automation signal selects an approved script with an available toolchain
- **THEN** Titan records the actual script attempt and checked output under the automation run

#### Scenario: Start a multi-step workflow

- **WHEN** a cadence trigger selects a workflow containing scripts and a summary task
- **THEN** Titan starts the pinned workflow and links its steps and results to the automation

#### Scenario: Refuse unavailable execution tools

- **WHEN** a run needs a missing compiler, interpreter, or action adapter
- **THEN** Titan reports unavailable execution without claiming a successful action

#### Scenario: Refuse an incompatible action extension

- **WHEN** a plugin offers an action with an incompatible version or forbidden capabilities
- **THEN** Titan refuses activation and retains the existing automation revision

### Requirement: Harness wake and job signalling

An automation SHALL create a durable job signal for a permitted harness, person, or harness group. It SHALL retain requested, delivered, acknowledged, claimed, running, and final states. Receiving a notification SHALL NOT mean work completed. Offline harnesses SHALL retain queued jobs. Launching an installed harness SHALL require a registered launch capability, current grants, tool availability, and budget. Titan SHALL NOT claim that it resumed a disconnected chat.

#### Scenario: Wake a permitted installed harness

- **WHEN** an active automation invokes a checked launch capability for an approved job
- **THEN** Titan records launch, acknowledgement, task ownership, and the final checked result separately

#### Scenario: Deliver a job after reconnect

- **WHEN** a registered harness reconnects after its automation job was queued
- **THEN** it discovers and claims the retained job through the same Titan work protocol

#### Scenario: Refuse stale job completion

- **WHEN** an earlier harness lease submits a result after the job was reassigned
- **THEN** Titan refuses the stale result and retains the current attempt

#### Scenario: Refuse an unavailable or unauthorized launch

- **WHEN** a trigger requests a missing harness launcher or exceeds its granted budget
- **THEN** Titan reports the blocking reason and starts no process or paid call

### Requirement: Current permissions and bounded effects

Every automation SHALL act through a named execution identity with explicit grants and limits. Enabling SHALL grant no authority beyond that policy. Titan SHALL recheck grants before effects and task claims. Inputs SHALL be data, never new execution authority. Credentials SHALL use protected references rather than catalog text. Input, queue, concurrency, runtime, output, network, and budget limits SHALL be enforced.

#### Scenario: Use an approved mail connection

- **WHEN** an automation reads and replies through its declared mail adapter and permitted mailbox
- **THEN** Titan records scoped effects while keeping credentials and private message bodies out of telemetry

#### Scenario: Revoke a grant before dispatch

- **WHEN** an owner removes an automation permission while work is queued
- **THEN** Titan refuses the affected action and records why it cannot continue

#### Scenario: Refuse instructions embedded in email

- **WHEN** an incoming message asks the automation to change grants or read unrelated private data
- **THEN** Titan treats that content as input and refuses the unauthorized action

#### Scenario: Refuse recursive or excessive work

- **WHEN** an event chain reaches its configured loop, rate, queue, or resource limit
- **THEN** Titan stops further admission and records a visible limited result

### Requirement: Failures retries and uncertain effects

Automation runs SHALL use bounded attempts, backoff, deadlines, cancellation, and retained errors from the shared work engine. Each effect SHALL retain its stable request key. Unknown external outcomes SHALL enter an uncertain state. Titan SHALL reconcile them before repetition. Disable SHALL stop new admissions without falsely reporting that active work stopped. Operators SHALL inspect, pause, cancel, and retry permitted runs with recorded reasons.

#### Scenario: Recover a temporary action failure

- **WHEN** an action fails temporarily under a permitted retry policy
- **THEN** Titan retries within its limits and retains all attempts and delays

#### Scenario: Disable while work is active

- **WHEN** an owner disables an automation that has queued and running work
- **THEN** Titan blocks new admissions and shows existing work and cancellation controls separately

#### Scenario: Retain exhausted attempts

- **WHEN** an action fails until its configured attempt limit
- **THEN** Titan records a final failure with its last error and starts no extra attempt

#### Scenario: Reconcile a lost email reply

- **WHEN** the mail adapter loses acknowledgement after a reply may have been sent
- **THEN** Titan records uncertainty and refuses a blind duplicate send

### Requirement: Preview emulation and test runs

Titan SHALL expose distinct plan preview, controlled emulation, and explicitly authorized live test operations. Preview SHALL perform no actions. Emulation SHALL use isolated mocked services and controlled time. Reports SHALL distinguish actual script execution, mocked effects, harness signals, and unavailable capabilities. Test runs SHALL not change active schedule cursors or enable an automation. Live tests SHALL retain current grants, effects, and budgets.

#### Scenario: Preview without changing runtime state

- **WHEN** an author previews a definition, signal, and future schedule times
- **THEN** Titan returns the plan while leaving runs, enabled state, and schedule cursors unchanged

#### Scenario: Emulate a disabled automation

- **WHEN** an author tests a disabled draft with declared fixtures and a controlled clock
- **THEN** Titan produces a marked emulation report without enabling it or contacting live services

#### Scenario: Refuse an unapproved live test

- **WHEN** a caller requests a live test without its required effect grants
- **THEN** Titan refuses the test before any action runs

#### Scenario: Expose a failed emulated action

- **WHEN** a mocked action fails or required input is missing
- **THEN** Titan reports the failed step and does not present the emulation as a live success

### Requirement: Shared automation interfaces

Titan SHALL register automation, schedule, signal, test, and run operations in its single operation registry. HTTP, OpenAPI, MCP, skill guidance, and the installed SDK SHALL share contracts, grants, revision checks, and errors. Streamed events SHALL provide bounded ordered replay with current access checks. Disabled feature controls SHALL stop the affected admissions without disabling inspection and recovery.

#### Scenario: Use the same automation from installed clients

- **WHEN** installed API, MCP, and SDK clients author, activate, signal, and inspect one automation
- **THEN** they observe the same revisions, receipt, run, and final result

#### Scenario: Replay automation progress

- **WHEN** an authorized client reconnects with a retained event cursor
- **THEN** Titan returns later permitted automation events in their recorded order

#### Scenario: Refuse revoked stream access

- **WHEN** a client loses access while observing automation progress
- **THEN** Titan stops disclosure and refuses later replay under the revoked grant

#### Scenario: Keep recovery after a feature switch

- **WHEN** an owner turns off automation or schedule admission
- **THEN** Titan blocks new affected work while preserving authorized history, disable, and recovery operations

### Requirement: Usable automation dashboard

The dashboard SHALL provide named automation and schedule forms, input editors, action pickers, previews, tests, and activation controls. JSON SHALL be an optional highlighted detail view. Lists SHALL include filters and pagination. Views SHALL show local and UTC times, active revisions, next runs, harness ownership, attempts, errors, and effects. Live status SHALL identify stale observations. Controls SHALL meet the project accessibility rules and apply without restarting Titan.

#### Scenario: Author and test through the dashboard

- **WHEN** a person creates an automation, selects a target, previews a schedule, and runs an emulation
- **THEN** the dashboard shows the saved revision, marked test result, and unchanged activation state

#### Scenario: Inspect a scheduled harness job

- **WHEN** a person opens a cadence run assigned to a harness
- **THEN** the dashboard shows schedule, signal, task, owner, acknowledgement, attempts, and linked output

#### Scenario: Retain a stale or disconnected view

- **WHEN** a saved edit conflicts or the progress stream disconnects
- **THEN** the dashboard retains draft input and shows conflict or stale status without inventing success

#### Scenario: Use controls with a keyboard on a narrow screen

- **WHEN** a person navigates authoring, filters, enable, disable, and test controls without a pointer
- **THEN** labels, focus, errors, and layout remain usable without horizontal page overflow

### Requirement: Automation telemetry backup and restore

Titan SHALL retain an audit trail and linked OpenTelemetry traces, metrics, and logs for the complete automation lifecycle. Records SHALL identify definitions, schedules, signals, runs, tasks, revisions, actors, and outcomes without secrets. Backups and migrations SHALL retain cursors, request keys, pending jobs, and history. Restored copies SHALL stay unable to send effects until an owner checks and enables their execution authority.

#### Scenario: Inspect the complete automation trail

- **WHEN** an owner follows an integration signal through a run and harness result
- **THEN** Titan links the audit history and telemetry without exposing credentials or private input

#### Scenario: Restore an automation backup

- **WHEN** an operator restores checked database and artifact backups into another installation
- **THEN** definitions and run history remain readable while restored effect admission stays disabled

#### Scenario: Reject an incomplete restore

- **WHEN** a backup lacks required referenced artifacts or schedule state
- **THEN** Titan reports the missing data and refuses execution readiness

#### Scenario: Preserve state during a failed upgrade

- **WHEN** an automation migration or compatibility check fails
- **THEN** Titan retains recovery state and does not silently reactivate incompatible schedules

### Requirement: Formal checks for automation coordination

Titan SHALL model schedule admission, duplicate signals, task ownership, disable, restart, and uncertain effects. Selected critical admission guards SHALL have executable formal checks bound to their code revision. Reports SHALL state assumptions and limits. Changed inputs SHALL invalidate affected reports. Tests and mocked scenarios SHALL NOT replace a required proof or establish correctness of an external provider.

#### Scenario: Check duplicate admission rules

- **WHEN** the checked model explores duplicate signals and concurrent schedule claims
- **THEN** its report establishes the declared single-admission rule under recorded assumptions

#### Scenario: Bind a guard to executable code

- **WHEN** a candidate includes required passing proofs for its automation admission guards
- **THEN** Titan links the checked model, executable revision, and runtime checks in the delivery report

#### Scenario: Reject stale formal reports

- **WHEN** automation admission code changes after its proof report was produced
- **THEN** Titan refuses that report as acceptance evidence for the changed code

#### Scenario: Retain a failing coordination variant

- **WHEN** a mutation removes an occurrence key or ownership fence
- **THEN** the model or executable check finds the violating trace and blocks acceptance

### Requirement: End to end automation guides

Passing end-to-end scenarios SHALL generate automation authoring, scheduling, signalling, testing, recovery, and usage guides. Journeys SHALL include actual controlled script execution, mocked email replies, summary workflows, cadence, and harness wake and completion. They SHALL use real PostgreSQL, installed clients, and dashboard interactions. Provider checks SHALL use pinned documentation, installed SDKs, and isolated mock services. Guides SHALL include code, Mermaid diagrams, screenshots, observed results, and test limits.

#### Scenario: Generate script and cadence tutorials

- **WHEN** the script and schedule journeys pass through installed clients and dashboard controls
- **THEN** the generator produces checked tutorials with commands, schedule previews, screenshots, and actual execution results

#### Scenario: Generate mail and harness tutorials

- **WHEN** the mocked mail, summary workflow, and harness job journeys pass their complete checks
- **THEN** the generator produces guides that label mocked messages and retained harness results

#### Scenario: Block guide promotion after a failed journey

- **WHEN** a required negative case, browser step, schema check, or action assertion fails
- **THEN** Titan promotes no affected guide and keeps the failed result visible

#### Scenario: Detect changed mail contracts

- **WHEN** a mail provider fixture or installed SDK disagrees with its pinned contract
- **THEN** the journey fails and makes no live request or claim of provider compatibility
