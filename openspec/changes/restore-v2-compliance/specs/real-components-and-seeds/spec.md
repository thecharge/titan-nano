## ADDED Requirements

### Requirement: Real component protocol

External MCP components SHALL perform initialize, session handling and tools/list over stdio or streamable HTTP, and GitHub, Jira and Slack components SHALL call their real APIs with injected secrets.

#### Scenario: Plug a GitHub MCP server

- **WHEN** an operator registers an external MCP server
- **THEN** its tools are discovered and callable from a workflow

### Requirement: Seeded v1 workflows

Personas and workflows SHALL be seeded with parallel, multi-step and sequential structure as in v1.

#### Scenario: Fresh start

- **WHEN** a clean install starts
- **THEN** the seeded personas and workflows are listed and runnable
