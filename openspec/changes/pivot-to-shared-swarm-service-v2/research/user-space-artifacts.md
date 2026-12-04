# User and project artifact storage

## Current state

Inspection on 2026-12-04 found partial persistent storage, not a delivered artifact service.

- `packages/config/src/lifecycle.ts` selects a configured state directory or the user home at `~/.titan/server-v2`.
- `packages/constants/src/lifecycle.ts` lists `postgres`, `knowledge`, `artifacts`, `backups`, `telemetry`, and `config` folders.
- `apps/server/src/bootstrap.ts` creates those folders and binds the PostgreSQL folder into its managed database container.
- Bootstrap checks private root permissions and rejects symbolic links while preparing directories.
- The inspected bootstrap does not register separate project artifact roots or provide an object storage index and transfer lifecycle.
- No checked artifact upload, download, resume, or dashboard file browser is delivered by this assessment.

The existing deployment spec already requires persistent user and project spaces and checked mounts. Folder creation does not satisfy those requirements.

## Agreed extension

The owner requested upload, download, streaming, indexing, a dashboard, and a local or S3-compatible storage adapter. Capture this in the existing v2 change under `user-space-artifacts`. Keep its acceptance cases pending until implemented and tested.

Choose local folders as the default. Keep file ownership, index records, revisions, and durable transfer state in PostgreSQL. Provide an optional connection to a separately managed MinIO or RustFS endpoint. This does not add another service to the default Titan installation. Installing or operating such an external server remains a separate deployment decision.

S3 compatibility describes the remote adapter contract. This change does not require Titan to implement an S3 server. API, MCP, SDK, skills, and dashboard operations remain capabilities of the same Titan server. HTTP streams carry file bytes. MCP tools control sessions and return authorized transfer details.

## Primary contracts

Reviewed on 2026-12-04:

- [RustFS S3 compatibility matrix](https://docs.rustfs.com/en/reference/s3-compatibility): lists tested object operations, range reads, signed links, and core multipart operations. It excludes some multipart listing cases and lists planned behavior. This is a declared contract, not evidence that Titan passed it.
- [RustFS S3 protocol](https://docs.rustfs.com/en/administration/protocols/s3): describes API scope and access controls and states that compatibility has limits.
- [RustFS JavaScript SDK guide source](https://github.com/rustfs/docs.rustfs.com/blob/main/content/en/developer/sdk/javascript.md): shows the AWS SDK connection approach. Pin the SDK and source revision when implementing adapter checks.

RustFS documents limits on encrypted object portability. Do not copy encrypted backing files between providers and assume they remain readable. Use checked object API transfers and verify restored contents.

Provider and SDK versions remain to be pinned during implementation. No live MinIO or RustFS endpoint was used. No new container, service, bucket, credential, or volume was created for this assessment.

## Delivery checks

Task group 32 covers roots, adapters, streaming, recovery, indexing, dashboard controls, and generated guides. Positive and negative cases cover both local storage and mocked S3 contracts. Reports must distinguish mock results from actual provider execution.

Tests must prove access isolation, checksum checks, bounded transfers, quota refusal, cancellation, restart recovery, and backup restoration. Changing storage settings must preserve active transfers and prior revisions without restarting Titan. No task is complete from this document alone.
