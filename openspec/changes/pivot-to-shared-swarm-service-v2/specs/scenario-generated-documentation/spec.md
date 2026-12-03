## ADDED Requirements

### Requirement: Complete end-to-end delivery flow

The release gate SHALL execute the declared operation-to-client flow against real Docker services and PostgreSQL through configured ingress. It SHALL include HTTP, MCP, packaged CLI and SDK consumers, dashboard browsers, and documentation browsers with stubbed model responses.

#### Scenario: Packaged consumers through ingress

- **WHEN** the complete local release gate runs with pinned prepared dependencies
- **THEN** it checks packaged consumers, declared protocols, dashboard behavior, and generated documentation without using private application routes as substitutes

#### Scenario: Failed required consumer

- **WHEN** an installed SDK, MCP, CLI, or browser acceptance case fails
- **THEN** the complete gate fails and cannot claim successful delivery based on passing unit cases

### Requirement: Complete documentation producer manifest

Every delivered README, guide, reference, walkthrough, architecture page, dashboard page, and report SHALL come from a registered end-to-end producer. Each producer SHALL bind checked source inputs, required scenarios, and output paths. OpenSpec and scenario narratives SHALL remain authored planning inputs rather than claims of observed behavior.

#### Scenario: Generated operator guide

- **WHEN** a passing recovery scenario records commands and restored task evidence
- **THEN** its registered producer generates the operator guide with scenario and source provenance

#### Scenario: Uncovered documentation output

- **WHEN** a delivered guide has no producer, checked source input, or required passing scenario
- **THEN** documentation coverage verification fails before release

### Requirement: Atomic checked documentation output

The recorder SHALL stage generated documentation and promote a complete version only after every required scenario and document check passes. Checks SHALL include secret scanning, language, spelling, formatting, links, diagrams, site build, and browser acceptance.

#### Scenario: One transport fails

- **WHEN** an authoring guide passes HTTP scenarios but a required MCP scenario fails
- **THEN** no new documentation version is promoted and the previous version remains intact

#### Scenario: Generated page fails in browser

- **WHEN** all operation scenarios pass but a generated dashboard guide has a broken evidence link
- **THEN** the site acceptance fails and prevents promotion of the staged output

### Requirement: Safe and honest recorded evidence

The recorder SHALL exclude credentials before retaining exchanges and scrub and scan generated text, assets, and screenshots before promotion. Pages SHALL distinguish real dependencies, stubs, unsupported cases, and missing evidence.

#### Scenario: Stubbed campaign guide

- **WHEN** a campaign scenario uses real PostgreSQL and stubbed coding backends
- **THEN** its generated guide states those boundaries and does not claim live model accuracy

#### Scenario: Secret in a recording

- **WHEN** a recording or screenshot exposes a seeded private token
- **THEN** the privacy check fails, the unsafe artifact is excluded from delivery, and documentation promotion stops

### Requirement: Repeatable generation and stale-output refusal

Independent scenario runs with identical pinned inputs SHALL produce equivalent delivered documentation after declared normalization. The gate SHALL reject manually edited or stale generated output and retain raw checked results.

#### Scenario: Independent repeat generation

- **WHEN** separate clean scenario runs produce different fixture identifiers but the same checked outcomes
- **THEN** declared normalization preserves equivalent pages and both runs retain their original evidence

#### Scenario: Normalization hides a failure

- **WHEN** normalization would remove an error, permission result, negotiated protocol, or unresolved proof status
- **THEN** validation rejects that normalization rather than treating the outputs as equivalent

### Requirement: Declared protocol and visual evidence

HTTP and SDK acceptance SHALL check the sibling's HTTP/1.1, HTTP/2, and HTTP/3 matrix through ingress with certificate verification. MCP SHALL test its declared transport revisions. Browser producers SHALL retain screenshots and interaction results tied to pinned environments.

#### Scenario: Protocol fallback

- **WHEN** the HTTP/3 client receives a response over another protocol
- **THEN** the scenario fails despite a successful response body and generates no passing protocol guide

#### Scenario: Browser evidence changed

- **WHEN** a dashboard component or font changes after screenshots were recorded
- **THEN** the earlier browser evidence is stale and fresh acceptance is required before generating the new dashboard guide

### Requirement: Plain language and Simplified Technical English

All authored and generated project documentation SHALL follow ISO 24495-1:2023 and the pinned ASD-STE100 writing rules. This includes OpenSpec, templates, guides, reports, and MCP skill and workflow instructions. The project SHALL maintain approved technical terms and meanings while preserving exact commands, identifiers, quotes, and legal text.

#### Scenario: Checked generated skill instructions

- **WHEN** a producer creates an MCP skill guide from passing service scenarios
- **THEN** its instructions use the checked vocabulary and writing rules before the guide or skill is published

#### Scenario: Unclear authored template

- **WHEN** a documentation template contains a forbidden word use or an instruction that breaks the selected writing rules
- **THEN** the language gate reports its location and blocks generated documentation promotion

### Requirement: Retained language review evidence

The documentation gate SHALL check authored inputs and rendered output and retain the rule set, terminology decisions, and reader review. Missing required checks SHALL block promotion without claiming complete standards compliance from partial automated checks.

#### Scenario: Exact command with plain explanation

- **WHEN** a guide includes a required command with technical identifiers outside ordinary vocabulary
- **THEN** the guide preserves the command and provides a checked plain-language explanation with approved terminology

#### Scenario: Missing technical language checks

- **WHEN** the current checker enforces sentence length but lacks a required STE vocabulary or meaning check
- **THEN** the report marks that check pending and prevents a successful language gate or full compliance claim
