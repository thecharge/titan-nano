## ADDED Requirements

### Requirement: Blog-derived design tokens

The dashboard and generated documentation site SHALL use a local versioned design-token set derived from the public sndv.xyz blog. Tokens SHALL preserve its orange, charcoal, and light-grey visual language with distinct semantic roles for text, surfaces, focus, and status.

#### Scenario: Matching visual language

- **WHEN** a user opens the dashboard in light or dark mode
- **THEN** its palette, typography, compact metadata, borders, and spacing match the recorded public blog reference

#### Scenario: Unsafe accent pairing

- **WHEN** a component uses orange text on a light background without meeting the required text contrast
- **THEN** token and browser checks reject the pairing before release

### Requirement: Reusable dashboard components

The dashboard SHALL use shared components for navigation, workspace selection, search, filters, paginated tables, status badges, timelines, and evidence details. Components SHALL define loading, empty, failed, unavailable, stale, and permission-denied states.

#### Scenario: Filter and inspect

- **WHEN** a member filters campaigns by state and opens one result
- **THEN** the dashboard preserves filter context and exposes the selected campaign's pinned inputs, timeline, challenges, and decision evidence

#### Scenario: Empty or failed list

- **WHEN** a catalog query returns no results or its service request fails
- **THEN** the component distinguishes a valid empty result from a failed request and provides a usable recovery action

### Requirement: Scoped operational views

The dashboard SHALL provide authorized views for runs, campaigns, queues, messages, knowledge, personas, skills, workflows, and verification. It SHALL use shared service operations and preserve existing run inspection. Human lifecycle controls SHALL use the same explicit mutation permissions as MCP clients.

#### Scenario: Follow verification evidence

- **WHEN** an authorized member opens a run's verification report
- **THEN** the dashboard shows its candidate revision, checked properties, assumptions, result, and related counterexamples

#### Scenario: Foreign deep link

- **WHEN** a user opens a dashboard link into another workspace without a grant
- **THEN** neither the page nor its fetched payload discloses protected content or existence details

### Requirement: Honest live state

The dashboard SHALL show last update, connection status, and distinct unknown, pending, failed, and successful evidence states. It SHALL never infer success from absent or stale evidence.

#### Scenario: Event connection lost

- **WHEN** a live event connection disconnects while a campaign is running
- **THEN** the dashboard marks the retained data stale, shows its last update, and reconnects using authorized replay

#### Scenario: Missing proof result

- **WHEN** a candidate has no completed required proof report
- **THEN** its status remains pending or unknown and displays no successful verification indicator

### Requirement: Accessible responsive interaction

Dashboard components SHALL provide keyboard operation, visible focus, semantic labels, non-color status cues, and reduced-motion behavior. All ordinary text SHALL meet a contrast ratio of at least 4.5:1 under the documented accessibility standard. Narrow and wide layouts SHALL preserve access to filters, table data, and evidence.

#### Scenario: Keyboard inspection on a narrow view

- **WHEN** a keyboard user navigates a narrow dashboard, applies a filter, and opens an evidence panel
- **THEN** controls remain reachable, focus stays visible, and status meaning remains available without color perception

#### Scenario: Motion preference and long identifiers

- **WHEN** a user requests reduced motion and a row contains a long artifact identifier
- **THEN** transitions respect the preference and wrapping or scoped scrolling preserves usable navigation and content

### Requirement: Browser-verified visual documentation

Dashboard acceptance SHALL include actual browser interactions and reviewed visual baselines in a pinned browser and font environment. Passing scenarios SHALL generate the dashboard guide and screenshots using public-safe fixtures.

#### Scenario: Recorded component guide

- **WHEN** the browser suite passes theme, filtering, pagination, evidence, and reconnect cases
- **THEN** the documentation producer emits the corresponding component guide with matching checked screenshots and provenance

#### Scenario: Screenshot passes but interaction fails

- **WHEN** a page matches its visual baseline but keyboard selection or an evidence link is broken
- **THEN** dashboard acceptance and new documentation promotion fail

### Requirement: Complete human lifecycle controls

The dashboard SHALL expose authorized problem, specification, backlog, priority, channel, blackboard, team, task, review, approval, delivery, and operations controls through shared service contracts. Every mutation SHALL use current grants, expected revisions, and audit events.

#### Scenario: Person participates end to end

- **WHEN** a person creates a problem, prioritizes work, joins its channel, reviews evidence, and authorizes a permitted next step
- **THEN** the dashboard and MCP show the same revisions, permissions, and retained decisions

#### Scenario: Stale dashboard approval

- **WHEN** a person approves a candidate after its specification revision changed
- **THEN** the service refuses the stale approval and the dashboard requests a current review

### Requirement: Unified steering and administration workspace

The dashboard SHALL combine KB, workflow and swarm inspection, calibration, steering, telemetry, all capability controls, all configuration controls, and rolling release management. Browser acceptance SHALL exercise those controls through shared service operations and retained events.

#### Scenario: User steers and operates Titan

- **WHEN** a person finds cited knowledge, recalibrates a swarm, redirects a task, inspects traces, changes a setting, and requests an upgrade
- **THEN** the dashboard retains linked operation states and current revisions throughout the complete authorized journey

#### Scenario: Control is decorative only

- **WHEN** a required dashboard control renders but cannot perform its registered operation or recover after reconnect
- **THEN** browser acceptance fails rather than treating its visual presence as capability coverage

### Requirement: Readable catalog authoring and previews

The dashboard SHALL provide named fields for knowledge, skills, personas, workflow steps, and pinned references. Advanced JSON editing SHALL show syntax colors and stay in sync with those fields. Saved previews SHALL show skill MDX, persona objectives, knowledge claims, and workflow dependency diagrams. Authored content SHALL NOT execute embedded code or expand permissions.

#### Scenario: Author and inspect a workflow

- **WHEN** a person saves two steps with pinned skills and a dependency between the steps
- **THEN** the browser shows the saved graph and pinned inputs through the same catalog contract as MCP

#### Scenario: Unsafe authored content

- **WHEN** a skill contains an active link, raw script, unknown component, or embedded expression
- **THEN** the preview excludes active behavior and preserves the service permission boundary

### Requirement: Documentation within the dashboard

The dashboard SHALL include a documentation section for all generated guides. Pages SHALL render Markdown, code blocks with syntax colors, Mermaid diagrams, and checked screenshots. Browser scenarios SHALL generate images for each described dashboard function. The recorder SHALL bind pages and images to their checked inputs and passing scenarios.

#### Scenario: Read a generated guide

- **WHEN** a person selects Documentation and opens a current generated guide
- **THEN** the browser shows its text, code blocks, diagrams, screenshots, and evidence status without leaving Titan

#### Scenario: Changed or missing guide

- **WHEN** a page, image, checked source, or required test result is missing or changed
- **THEN** the dashboard shows the guide as unavailable and the documentation gate blocks promotion

### Requirement: Script editor and live workflow inspection

The dashboard SHALL provide script catalog authoring with language selection, syntax colors, file editing, input forms, diagnostics, revision differences, and emulation controls. It SHALL show missing execution tools without blocking drafts. Workflow authoring SHALL expose personas, skills, scripts, knowledge, scheduling, retries, and error policy. Live run views SHALL show agents, people, tasks, turns, parallel branches, attempts, delays, errors, and redacted inputs and outputs. Permissions, audit history, connection state, and replay SHALL apply to every view.

#### Scenario: Author a script and inspect its run

- **WHEN** an owner saves a script without its compiler installed, selects a compatible executor, and starts an admitted workflow
- **THEN** the browser preserves the draft and later displays actual task ownership, output, retry history, and linked knowledge

#### Scenario: Lose the live connection or permission

- **WHEN** a live run connection drops or the viewer loses a required grant
- **THEN** the dashboard marks retained state stale, stops protected delivery, and resumes only through authorized replay

### Requirement: Usable live authoring and discovery

The dashboard SHALL provide a keyboard menu button, list filters, pagination, and filtered paginated reference pickers. Markdown and script editors SHALL provide formatting or syntax controls and safe previews. Workflow diagrams SHALL update after field edits and step removal. The same service contracts SHALL expose every data action through API, MCP, SDK, and applicable event streams. SSE status SHALL show connection state and last update. Reconnect SHALL resume from the last checked cursor without replacing unsaved edits.

#### Scenario: Preview and choose a pinned input

- **WHEN** a person filters saved inputs, reads another result page, selects a version, and edits a workflow step
- **THEN** the form retains the exact input version and updates its diagram before saving through the shared catalog operation

#### Scenario: Failed stream or invalid draft

- **WHEN** SSE disconnects or a draft contains invalid JSON or active Markdown
- **THEN** the dashboard marks stale data, reconnects with checked replay, or shows a safe authoring error while retaining unsaved source
