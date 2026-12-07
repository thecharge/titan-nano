## ADDED Requirements

### Requirement: External tools back mutation, SAST and property layers

Each QA layer that names an industry practice SHALL run an external tool by its own command with a negative fixture and a retained report.

#### Scenario: Layer without command

- **WHEN** a layer has no command or tool
- **THEN** the QA gate fails instead of listing it
