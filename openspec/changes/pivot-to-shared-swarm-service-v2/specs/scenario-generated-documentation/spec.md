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

- **WHEN** a passing recovery scenario records commands and restored task results
- **THEN** its registered producer generates the operator guide with links to the scenario, sources, and their saved versions

#### Scenario: Uncovered documentation output

- **WHEN** a delivered guide has no producer, checked source input, or required passing scenario
- **THEN** documentation coverage verification fails before release

### Requirement: Atomic checked documentation output

The recorder SHALL stage generated documentation and promote a complete version only after every required scenario and document check passes. Checks SHALL include secret scanning, language, spelling, formatting, links, diagrams, site build, and browser acceptance.

#### Scenario: One transport fails

- **WHEN** an authoring guide passes HTTP scenarios but a required MCP scenario fails
- **THEN** no new documentation version is promoted and the previous version remains intact

#### Scenario: Generated page fails in browser

- **WHEN** all operation scenarios pass but a generated dashboard guide has a broken link to its test results
- **THEN** the site acceptance fails and prevents promotion of the staged output

### Requirement: Safe and honest saved results

The recorder SHALL exclude credentials before saving exchanges. It MUST remove private values and scan generated text, files, and screenshots before publication. Pages MUST state which dependencies were real, which used fixtures, which cases were unavailable, and which results are missing.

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
- **THEN** declared normalization preserves equivalent pages and both runs keep their original test results

#### Scenario: Normalization hides a failure

- **WHEN** normalization would remove an error, permission result, negotiated protocol, or unresolved proof status
- **THEN** validation rejects that normalization rather than treating the outputs as equivalent

### Requirement: Checked protocols and screenshots

HTTP and SDK acceptance SHALL check the sibling's HTTP/1.1, HTTP/2, and HTTP/3 matrix through ingress with certificate verification. MCP SHALL test its declared transport revisions. Browser producers SHALL retain screenshots and interaction results tied to pinned environments.

#### Scenario: Protocol fallback

- **WHEN** the HTTP/3 client receives a response over another protocol
- **THEN** the scenario fails despite a successful response body and generates no passing protocol guide

#### Scenario: Browser results changed

- **WHEN** a dashboard component or font changes after screenshots were recorded
- **THEN** the earlier browser results are out of date and the browser tests must pass again before generating the new dashboard guide

### Requirement: Plain language and Simplified Technical English

All authored and generated project documentation SHALL follow ISO 24495-1:2023 and the pinned ASD-STE100 writing rules. This includes OpenSpec, templates, guides, reports, and MCP skill and workflow instructions. The project SHALL maintain approved technical terms and meanings while preserving exact commands, identifiers, quotes, and legal text.

#### Scenario: Checked generated skill instructions

- **WHEN** a producer creates an MCP skill guide from passing service scenarios
- **THEN** its instructions use the checked vocabulary and writing rules before the guide or skill is published

#### Scenario: Unclear authored template

- **WHEN** a documentation template contains a forbidden word use or an instruction that breaks the selected writing rules
- **THEN** the language gate reports its location and blocks generated documentation promotion

### Requirement: Saved language review results

The documentation gate SHALL check authored inputs and rendered output and retain the rule set, terminology decisions, and reader review. Missing required checks SHALL block promotion without claiming complete standards compliance from partial automated checks.

#### Scenario: Exact command with plain explanation

- **WHEN** a guide includes a required command with technical identifiers outside ordinary vocabulary
- **THEN** the guide preserves the command and provides a checked plain-language explanation with approved terminology

#### Scenario: Missing technical language checks

- **WHEN** the current checker enforces sentence length but lacks a required STE vocabulary or meaning check
- **THEN** the report marks that check pending and prevents a successful language gate or full compliance claim

### Requirement: Tutorial from a completed three-person job

The documentation producer MUST generate a tutorial from the passing three-person job in spec multiplayer-problem-spaces. The tutorial MUST explain each person's actions, exact client setup, prompts, MCP calls, SDK calls, code changes, commands, and observed results. It MUST show failed checks, fixes, and the final decision. Missing required steps MUST block generation of a passing tutorial.

#### Scenario: Read and repeat the shared job

- **WHEN** the complete job passes with three separate identities and installed harnesses
- **THEN** its tutorial appears in the dashboard documentation section
- **AND** code blocks come from the checked commands, prompts, and calls
- **AND** Mermaid diagrams come from the saved workflow and task history
- **AND** screenshots show each person's view of the shared board, review round, agreement, and knowledge
- **AND** the guide states that model replies used local fixtures and live provider use was not tested

#### Scenario: Challenge fails or tutorial becomes stale

- **WHEN** a required challenge still fails or a source, command, screenshot, or code version changes after the run
- **THEN** Titan does not present the old tutorial as proof of the current job
- **AND** the producer reports the missing or changed step and requires a fresh passing run

### Requirement: Everyday words in product text

Titan MUST use common words in dashboard labels, messages, guides, prompts, and new code names. Use source history for provenance, source checks for corroboration, and challenge checks for falsification. Use test results, source links, or saved checks where each describes the actual information. Exact public identifiers and source quotes MUST remain correct and have a plain explanation.

#### Scenario: Read a shared work decision

- **WHEN** a person reads a job, review, source note, or blocked decision
- **THEN** the text names what happened, who acted, what needs checking, and the next action in everyday words
- **AND** simpler words do not remove a required check or imply that an unchecked note is correct

#### Scenario: Explain an existing technical identifier

- **WHEN** a tutorial includes an existing API field or command with a technical name
- **THEN** it preserves that exact identifier and explains its use in plain words
- **AND** the language check covers the surrounding explanation and new labels

### Requirement: Generated script and workflow tutorials

End-to-end tests SHALL generate script and workflow guides through MCP, API, installed SDK, and dashboard use. Scenarios SHALL cover each bundled language profile, absent toolchains, script editing, emulation, serial and parallel scheduling, retries, failure, and multiplayer turns. Guides SHALL include exact commands, code, diagrams, screenshots, knowledge history, and formal report limits. Reports SHALL separate checks of saved source, mock execution, actual toolchain execution, and live provider use.

#### Scenario: Repeat a complete script workflow example

- **WHEN** the required installed-client and browser scenarios pass with separate participant identities and checked local fixtures
- **THEN** the producer generates a dashboard guide showing authoring, assignments, attempts, review rounds, knowledge outputs, and observed results

#### Scenario: Refuse an unsupported execution claim

- **WHEN** a guide claims that a language ran when only its syntax colors or a mock response was checked
- **THEN** the documentation gate rejects promotion and names the missing execution check

### Requirement: Product README from checked authoring inputs

The root README and package READMEs SHALL come from checked authoring inputs and registered end-to-end producers. The root page SHALL explain the product, installation, startup, quick start guides, daily use, recovery limits, and links to full guides and API references. Commands, links, code blocks, diagrams, and stated capabilities SHALL match the tested version. Missing features SHALL remain marked as incomplete.

#### Scenario: Read and repeat a product quickstart

- **WHEN** a reader follows the generated product page on a prepared local installation
- **THEN** end-to-end tests check startup, API calls, MCP discovery, SDK use, dashboard rendering, diagrams, and guide references
- **AND** the page names required tools and distinguishes checked behavior from incomplete work

#### Scenario: Broken quickstart or guide reference

- **WHEN** a product page names an unknown guide or a required quickstart fails
- **THEN** generation fails and the earlier checked pages remain available

### Requirement: Refresh README pages before commit checks

The pre-commit hook SHALL refresh root and package READMEs through their end-to-end producers before checking the staged snapshot. Documentation-only commits SHALL also run README end-to-end checks. The hook SHALL stage only the declared generated README outputs. Failed generation SHALL block the commit and restore earlier pages. Unstaged authoring inputs or generated page edits SHALL stop automatic refresh without losing those edits. Complete documentation checks SHALL still govern publication.

#### Scenario: Commit a checked README update

- **WHEN** an author stages changed inputs and runs the normal commit hook with prepared test services
- **THEN** the hook generates the README pages, checks their scenarios, stages the declared outputs, and checks that staged version

#### Scenario: Preserve unfinished author edits

- **WHEN** an author has unstaged edits in a protected input or generated README
- **THEN** the refresh stops without overwriting or staging those edits

#### Scenario: Restore pages after generation failure

- **WHEN** a required scenario fails after changing a generated page
- **THEN** the refresh restores the earlier README pages and blocks the commit

### Requirement: Documentation authoring through Titan

Titan SHALL provide scoped documentation authoring, previews, generation, inspection, and version history through the same MCP, API, SDK, streams, and dashboard. Authors SHALL select source inputs, required scenarios, and output pages, including product READMEs. Titan SHALL check grants and current versions before changes. A failed scenario or document check SHALL prevent publication. The dashboard SHALL show source, generated output, changes, and current test results.

#### Scenario: Author and generate a product page

- **WHEN** an authorized author edits a product page through the dashboard or an installed client
- **THEN** the same server saves the versioned input and runs its required checks
- **AND** the author can inspect the resulting page and test results through MCP, API, SDK, streams, and dashboard

#### Scenario: Refuse stale or unauthorized edits

- **WHEN** a client submits an old source version or lacks permission to edit that documentation scope
- **THEN** Titan refuses the change and leaves the current source and output intact

#### Scenario: Required check fails before publication

- **WHEN** a documentation author requests publication while a required scenario or document check fails
- **THEN** Titan records the failure, keeps the earlier published version, and shows the failed check in the dashboard
