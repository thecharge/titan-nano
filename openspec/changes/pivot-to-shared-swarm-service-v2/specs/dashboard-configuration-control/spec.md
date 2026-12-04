## ADDED Requirements

### Requirement: Every capability and setting in dashboard

Every Titan capability, operation, setting, and configuration field SHALL have a discoverable dashboard view and declared control. A coverage manifest SHALL map the complete service and configuration registries to controls, permissions, browser cases, and generated guidance without silent omissions. Unregistered reads of configuration files, environment values, startup arguments, or controller inputs SHALL fail coverage checks.

#### Scenario: Discover every control

- **WHEN** an authorized owner searches the dashboard capability and settings catalog
- **THEN** every registered operation and configuration field has a usable mapped control and description

#### Scenario: New field without dashboard control

- **WHEN** a release adds a capability or setting without its dashboard control or introduces an unregistered configuration read
- **THEN** coverage verification fails before release despite a working MCP operation

### Requirement: Effective and desired configuration

The dashboard SHALL show every setting's effective and desired values, origin, scope, default, validation, dependencies, apply mode, and history. Authorized users SHALL change values through guided controls, including secret replacement without revealing stored secret values.

#### Scenario: Change a setting with inherited value

- **WHEN** an authorized user changes a workspace override through the dashboard
- **THEN** Titan previews the effect and records the new desired value, effective value, scope, and source

#### Scenario: Secret setting inspected

- **WHEN** a user opens provider or telemetry credentials in settings
- **THEN** the dashboard shows masked state and authorized replace or rotate controls without disclosing retained secret bytes

### Requirement: Validated coordinated configuration apply

Configuration writes SHALL use shared MCP contracts, current grants, expected revisions, cross-field checks, and retained audit events. The dashboard SHALL preview changes and distinguish validation, approval, application, verification, and failure.

#### Scenario: Conflicting configuration editors

- **WHEN** two operators save changes based on the same configuration revision
- **THEN** the service refuses the stale update and shows the conflicting fields without overwriting the accepted configuration

#### Scenario: Invalid auth change

- **WHEN** a proposed setting disables authentication on a distributed deployment
- **THEN** validation rejects the unsafe combination before it changes the effective configuration

### Requirement: Complete runtime and installation configuration control

Every runtime, bootstrap, environment, and deployment-owned Titan setting SHALL have an authorized dashboard change path. Titan SHALL apply configuration changes without restarting its server process. Titan SHALL check changes before applying them and retain the last working values on failure.

#### Scenario: Change settings without restarting Titan

- **WHEN** an operator changes a deployment-owned setting from the dashboard
- **THEN** Titan checks and applies the change without restarting its server process and reports desired and effective revisions

#### Scenario: Managed apply fails

- **WHEN** a deployment configuration change fails its health check
- **THEN** Titan retains the last known working configuration and reports recovery status rather than falsely showing the desired value as active

### Requirement: Hot feature switches with retained settings

Titan SHALL expose feature switches through the same settings contracts and dashboard controls. Switches SHALL retain permissions, expected revisions, request keys, defaults, and change history. They SHALL affect implemented capabilities without restarting Titan. Disabling a capability SHALL keep its data and recovery controls available. Missing or unsafe capabilities SHALL remain unavailable even if a caller requests that they be enabled.

#### Scenario: Turn an implemented capability off and on

- **WHEN** an owner disables catalog writes, skill discovery, or event reads through a current settings revision
- **THEN** new affected API, MCP, SDK, and dashboard calls use the saved switch without restarting the server

#### Scenario: Preserve switches during an older settings edit

- **WHEN** an older client changes numeric settings without sending feature fields
- **THEN** Titan preserves the current feature switch values

#### Scenario: Reject an unauthorized or stale switch change

- **WHEN** a caller lacks owner permission or sends an old settings revision
- **THEN** Titan refuses the change and keeps the current switches

#### Scenario: Disable event delivery during an open stream

- **WHEN** an owner disables event reads while a stream is open
- **THEN** the next checked read ends delivery and the client can later replay saved events after reads are enabled
