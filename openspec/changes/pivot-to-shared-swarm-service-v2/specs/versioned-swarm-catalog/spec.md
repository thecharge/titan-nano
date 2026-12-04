## ADDED Requirements

### Requirement: User and project knowledge spaces

The KB SHALL retain separate user and project scopes with owner, project, revision, provenance, and artifact-root identities. Authorized queries SHALL select user, project, or both scopes. Combined results SHALL retain their scope labels. Reading both spaces SHALL NOT copy or promote knowledge between them.

#### Scenario: User knowledge across projects

- **WHEN** a user opens a second registered project and queries their user knowledge
- **THEN** authorized user entries remain available while private entries from the first project remain excluded

#### Scenario: Combined knowledge query

- **WHEN** an authorized caller queries user and current-project knowledge containing entries with the same name
- **THEN** both permitted entries retain distinct identities, scope labels, revisions, and provenance

#### Scenario: Explicit scope promotion

- **WHEN** a caller promotes project knowledge to user scope or shares user knowledge with a project
- **THEN** Titan checks current authority, records the source revision, and requires fresh affected evidence without exposing unrelated private content

#### Scenario: Foreign project query

- **WHEN** a caller selects another project's identifier without a current grant
- **THEN** search, direct reads, artifact access, and events disclose none of that project's private knowledge

### Requirement: Complete catalog management

The service SHALL provide create, get, list, search, update, and delete operations for knowledge, personas, skills, scripts, and workflows. Every operation SHALL check workspace authority and apply bounded results.

#### Scenario: Manage each resource kind

- **WHEN** an owner creates, reads, searches, updates, and deletes an entry of each resource kind
- **THEN** each operation returns a schema-checked result and the deleted entry disappears from ordinary discovery

#### Scenario: Invalid catalog data

- **WHEN** a persona or workflow references a missing skill revision or an entry contains unknown fields
- **THEN** the service refuses the write without changing the catalog

### Requirement: Immutable catalog revisions

The service SHALL retain immutable revisions with author, content digest, workspace, lifecycle, and source references. Editing accepted knowledge SHALL create an unassessed revision without inheriting the earlier verification state.

#### Scenario: Pinned run input

- **WHEN** a skill changes after a campaign pins its previous revision
- **THEN** the campaign continues to reference the retained previous bytes and digest

#### Scenario: Delete referenced entry

- **WHEN** an owner deletes a persona referenced by retained run evidence
- **THEN** discovery hides it while authorized historical inspection can still resolve the pinned revision

#### Scenario: Edit accepted knowledge

- **WHEN** an owner changes the text of accepted knowledge
- **THEN** the new revision stays outside trusted retrieval until its own evidence satisfies publication policy

### Requirement: Instructions do not grant authority

The service SHALL treat skill instructions, script source, and persona tool requests as data requiring the executor owner's grants.

#### Scenario: Permitted skill use

- **WHEN** a pinned skill requests a file read allowed by the owner's grant
- **THEN** the executor can perform the read and records its authority and observation

#### Scenario: Embedded permission escalation

- **WHEN** an imported skill instructs an executor to disclose credentials or push without authority
- **THEN** the executor refuses that action regardless of the skill's publication state

### Requirement: Explicit revision sharing

The service SHALL require a revocable grant for sharing a specific catalog revision outside its workspace.

#### Scenario: Shared revision

- **WHEN** a recipient receives a grant for one knowledge revision
- **THEN** that recipient can retrieve that revision without gaining access to later revisions or its private source artifacts

#### Scenario: Revoked sharing

- **WHEN** the owner revokes the grant
- **THEN** new reads and dispatches using that grant fail while the audit records the revocation

### Requirement: Complete persona lifecycle

The MCP SHALL provide persona drafts, editing, validation, evaluation, publication, revision pinning, assignment, retirement, and history. Changes SHALL invalidate affected evaluations without changing actual executor identity or authority.

#### Scenario: Evaluate and assign persona

- **WHEN** an owner evaluates a persona revision and assigns it to a permitted workflow
- **THEN** the task pins that exact persona, skill references, grants, and evaluation history

#### Scenario: Persona changes after evaluation

- **WHEN** an author changes a published persona's instructions
- **THEN** the new draft cannot inherit the earlier revision's passing evaluation or active assignment silently

### Requirement: Knowledge for inspection and steering

The dashboard SHALL provide a prominent KB workspace with search, authoring, source provenance, corroboration, trust state, conflicts, history, and task links. Users SHALL inspect, attach, correct, or withdraw scoped knowledge used by workflows without silently changing pinned evidence.

#### Scenario: Steer with cited knowledge

- **WHEN** a user selects accepted KB evidence and attaches it to a workflow directive
- **THEN** Titan creates a traceable context revision with source links and exposes the change to assigned harnesses

#### Scenario: Quarantined knowledge presented as trusted

- **WHEN** a user attempts to apply quarantined or retracted material as accepted task evidence
- **THEN** Titan preserves its trust label and blocks any policy that requires verified knowledge

### Requirement: Knowledge within workflow and script runs

Workflow and script inputs SHALL retain knowledge scope, source history, trust state, exact revision, and current access rules. Parallel tasks and multiplayer assignments SHALL receive only their permitted context. Generated knowledge SHALL enter the same authoring and source-check lifecycle. A successful script or workflow SHALL NOT turn unassessed output into trusted knowledge automatically.

#### Scenario: Build knowledge during a shared run

- **WHEN** a permitted script or agent produces a knowledge draft linked to a task result
- **THEN** Titan retains the producing run, inputs, author, source links, and unassessed state for later checks

#### Scenario: Keep private knowledge out of another assignment

- **WHEN** one branch or participant cannot read knowledge attached to another task
- **THEN** Titan excludes its contents from assignment inputs, script files, logs, exports, events, and emulation reports
