## ADDED Requirements

### Requirement: V1 assets are retained

Material deleted by commit 461b9af3 SHALL be restored unless the user approves its removal.

#### Scenario: Deleted asset

- **WHEN** a v1 asset is absent from the branch without approval
- **THEN** the compliance inventory fails
