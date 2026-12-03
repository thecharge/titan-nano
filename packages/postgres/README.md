# @titan/postgres

## Responsibilities

Owns the v2 PostgreSQL connection pool and transactional migration ledger. It does not import the legacy storage packages or use SQLite. Connections start lazily, use a fixed pool limit, and stop after their owner closes.

## Public contract

`PostgresDatabase` accepts a PostgreSQL connection URL. `migrate` accepts a bounded, ordered plan with exact source digests. The caller must supply trusted release migrations and a dedicated migration identity. Never expose migration source input through HTTP or MCP.

Migration execution and ledger writes share one transaction and an advisory lock. A PostgreSQL function prevents migration text from ending that transaction. The function uses the caller's authority and has no public execution grant. A failed transaction preserves the previous committed ledger and schema.

`ready` returns false until migration succeeds. It checks the current ledger against that plan. A database outage, changed history, pending migration, active migration, or closed owner returns false. This checks migration readiness. It does not establish application readiness, tenant isolation, or release acceptance.

`close` drains or closes the owner's connections within the configured timeout. It never removes database state.

## Verification

Production qualification is pending. Required cases cover real PostgreSQL, concurrent migration owners, interrupted transactions, changed history, transaction-control refusal, restart, and explicit readiness. Package tests and generated delivery documentation must pass before this package enters a release.

## Limits

Migration input is privileged release code. Digests detect changed bytes; they do not prove the author is trusted. The release controller must check that authority before invoking this package. The package does not create application roles or implement workspace policy, queues, backups, or domain storage contracts.
