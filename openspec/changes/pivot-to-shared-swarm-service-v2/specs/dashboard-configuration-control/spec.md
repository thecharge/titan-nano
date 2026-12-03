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

Every runtime, bootstrap, environment, restart-required, and deployment-owned Titan setting SHALL have an authorized dashboard change path. Changes SHALL stage a managed apply plan when immediate application is impossible and retain rollback and reconnect guidance.

#### Scenario: Change restart required setting

- **WHEN** an operator changes a deployment-owned setting from the dashboard
- **THEN** Titan stages, applies, and verifies the authorized restart plan and reports desired and effective revisions after reconnect

#### Scenario: Managed apply fails

- **WHEN** a deployment configuration change fails its health check
- **THEN** Titan retains the last known working configuration and reports recovery status rather than falsely showing the desired value as active
