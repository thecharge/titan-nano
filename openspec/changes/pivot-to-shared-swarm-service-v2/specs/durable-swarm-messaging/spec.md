## ADDED Requirements

### Requirement: Atomic state and messages

The service SHALL commit each state change and its outgoing message within one storage transaction before acknowledging success.

#### Scenario: Crash after commit

- **WHEN** the service crashes after committing a task but before sending its notification
- **THEN** restart recovers the task and sends its retained message

#### Scenario: Crash before commit

- **WHEN** storage fails before committing a task and outgoing message
- **THEN** neither becomes visible and repeating the request can create the intended task once

### Requirement: Leased work with duplicate protection

The service SHALL use expiring task leases and increasing fencing tokens to reject stale results. A fencing token identifies the current owner generation. Delivery SHALL be at least once with duplicate application rejected.

#### Scenario: Duplicate receipt

- **WHEN** a consumer receives the same committed message twice
- **THEN** it acknowledges both deliveries but applies the message once

#### Scenario: Expired executor

- **WHEN** an earlier executor submits a result after another executor receives a newer lease
- **THEN** the service rejects the stale result without overwriting the current attempt

### Requirement: Durable ordered observation

The service SHALL retain message identity, sender, recipient, conversation, correlation, schema version, and sequence. It SHALL provide cursor replay ordered within each conversation.

#### Scenario: Reconnect observer

- **WHEN** an authorized observer reconnects with a retained cursor
- **THEN** it receives later committed events in conversation order without depending on live notifications

#### Scenario: Expired cursor

- **WHEN** an observer supplies a cursor outside retention
- **THEN** the service reports the gap and provides a scoped snapshot recovery path

### Requirement: Bounded recovery and honest cancellation

The service SHALL enforce queue quotas, fair workspace scheduling, retry limits, and inspection of exhausted tasks. It SHALL distinguish cancellation requests from confirmed termination and reconcile uncertain external effects before retry.

#### Scenario: Cancellation acknowledged

- **WHEN** an executor confirms it stopped a cancelled assignment
- **THEN** the task records confirmed cancellation and retains already produced evidence

#### Scenario: Lost side effect acknowledgement

- **WHEN** an executor disconnects after an external action whose completion is unknown
- **THEN** the task records uncertainty and refuses automatic repetition until reconciliation or a safe request key resolves it
