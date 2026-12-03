## ADDED Requirements

### Requirement: Traceable staged ingestion

The service SHALL retain source bytes, digests, spans, context, extractor versions, candidates, and stage outcomes before final knowledge publication. Unassessed and quarantined candidates SHALL remain outside trusted retrieval.

#### Scenario: Restart ingestion

- **WHEN** ingestion stops after persisting extraction but before verification
- **THEN** restart resumes from the retained candidate without making it trusted knowledge

#### Scenario: Missing source fact

- **WHEN** a source requires rotation within 30 days but the candidate states only that days exceed zero
- **THEN** the coverage check records the omitted deadline and blocks automatic acceptance despite any mutation score

### Requirement: Non-vacuous formal verification

The service SHALL check base satisfiability and source-derived obligations before using formal mutation results. It SHALL restrict input to its declared grammar and preserve unsupported, unknown, and timeout outcomes.

#### Scenario: Contradictory candidate

- **WHEN** the candidate requires both days below zero and days above zero
- **THEN** the service records inconsistent assumptions and cannot award a passing verification result

#### Scenario: Unsupported quantifier

- **WHEN** a quantified formula reaches a verifier restricted to quantifier-free input
- **THEN** the service records an unsupported outcome without attempting unsafe rewriting or automatic publication

### Requirement: Eligible mutation reporting

The service SHALL classify mutations against source-grounded obligations and count only justified contradictions in the kill-rate denominator. It SHALL report survived, unresolved, equivalent, excluded, and absent mutations separately.

#### Scenario: Compatible boundary weakening

- **WHEN** the candidate requires days at most 30 and a mutant permits days at most 31
- **THEN** their compatibility does not count as a missed contradiction or establish that the candidate is wrong

#### Scenario: No eligible mutations

- **WHEN** a claim yields no independently justified contradictory mutants
- **THEN** the report marks mutation coverage unassessed without declaring the claim false or verified

### Requirement: Calibrated language evidence

The service SHALL check original-claim entailment before language mutants and require complete, identified, valid probability results from a calibrated evaluator. Natural language inference estimates relationships between text pairs; its results SHALL remain statistical evidence.

#### Scenario: Incomplete evaluator batch

- **WHEN** an evaluator returns fewer results than requested or a probability that is not a finite number
- **THEN** the stage records an invalid result and blocks automatic acceptance

#### Scenario: Negated modal or numeric identifier

- **WHEN** a source contains must not or a numeric document identifier
- **THEN** deterministic mutation does not create double negation or label an identifier edit as a factual contradiction without justification

### Requirement: Transactional acceptance and retraction

The service SHALL publish knowledge only while source, evidence, calibration policy, and candidate revisions remain current. It SHALL mark dependent claims stale after source retraction and preserve contextual conflicts.

#### Scenario: Source retracted

- **WHEN** an accepted claim's source is retracted
- **THEN** trusted retrieval excludes that claim pending reassessment and authorized inspection retains its evidence history

#### Scenario: Policy changes during verification

- **WHEN** acceptance policy changes before an ingestion result commits
- **THEN** publication fails its version check and requires reassessment under the current policy

### Requirement: Complete provenance graph

Ingestion SHALL link source versions, bytes, spans, transformations, extractor and evaluator configuration, claims, evidence, derivations, assumptions, and decisions. Retraction SHALL invalidate dependent knowledge and affected work evidence through those links.

#### Scenario: Explain a trusted claim

- **WHEN** a member inspects an accepted claim from a completed campaign
- **THEN** Titan traces its supporting and opposing sources, transformations, checks, policy, and acceptance decision

#### Scenario: Upstream evidence invalidated

- **WHEN** a source used by derived claims and release evidence is corrected or retracted
- **THEN** affected records become stale and cannot retain current acceptance solely from their earlier result

### Requirement: Independent corroboration and conflict

Corroboration SHALL compare claim scope, units, dates, context, source authority, and shared origin before counting independent evidence. Reports SHALL retain support, contradiction, insufficient evidence, and unresolved disagreement without treating majority agreement as proof.

Titan SHALL group sources through all known shared origins and copied document digests before counting independent evidence. Ineligible source history SHALL retain its lineage links. New trusted review evidence SHALL invalidate affected acceptance and downstream work before trusted retrieval or dispatch.

#### Scenario: Corroborate scoped evidence

- **WHEN** independent sources bear on the same scoped claim under the current policy
- **THEN** the report records their origin, relationship, uncertainty, and policy result before publication

#### Scenario: Repeated upstream source

- **WHEN** several articles copy the same source and appear to agree
- **THEN** the report identifies their shared origin and cannot count them as independent corroboration

#### Scenario: Overlapping origin and document links

- **WHEN** two different documents share an origin and a third document copies the first under another origin
- **THEN** Titan counts one connected evidence group, despite two distinct origins and two distinct document digests

#### Scenario: Withdrawn source retains copy links

- **WHEN** two eligible sources remain connected through the lineage of an ineligible source
- **THEN** that history still prevents counting the eligible sources as independent

#### Scenario: Later review changes accepted evidence

- **WHEN** a trusted review adds a contradiction or joins previously separate source groups after claim acceptance
- **THEN** affected claims and work lose current acceptance until reassessment passes the current evidence and policy gates

### Requirement: Complete ingestion research minimum

Full ingestion delivery SHALL retain the supplied research capabilities while correcting unsound gates. This includes bounded SMT2 AST relational, Boolean, numeric, and quantified mutations, exact prose edits, calibrated NLI, provenance, corroboration, and transactional quarantine. Unsupported required operators SHALL remain delivery gaps rather than disappear from scope.

#### Scenario: Quantified AST mutation qualification

- **WHEN** a bounded quantified formula is admitted by the reviewed formal grammar
- **THEN** mutation preserves bindings and complete declarations and retains solver and source-grounded classification results

#### Scenario: Omitted research operator

- **WHEN** the implemented ingestion gate omits a required research operator or treats all mutants as contradictions
- **THEN** complete ingestion qualification fails without weakening the research minimum
