# @titan/storage

## Responsibilities

Write and inspect file bytes with bounded buffers. Open checked local folders on Linux. Keep constants, messages, and Zod contracts in their owning packages.

## Public contract

Import `writeArtifactBytes`, `inspectArtifactBytes`, `openArtifactDirectory`, `createArtifactObject`, `openArtifactObject`, and `ArtifactStorageError` from `@titan/storage`.

The writer takes an open empty regular file, a byte stream, a checked plan, and a cancellation signal. The plan declares the byte count, SHA-256 checksum, buffer size, and time limit. Incoming chunks can exceed the buffer size. The writer splits them into bounded writes and awaits partial writes.

Inspect saved bytes before marking a file ready. `inspectArtifactBytes` reads the file again and checks its byte count and checksum. A received-byte receipt alone does not establish that the stored file is ready.

`openArtifactDirectory` takes an absolute folder path and refuses symbolic links at each component. An open directory descriptor identifies a folder even if its path changes. The implementation uses Linux descriptor paths. Other platforms remain unverified.

`inspectArtifactDirectory` returns device and inode identities as exact decimal strings. The inode is the file system's number for that directory. `checkArtifactRootSeparation` rejects identical directories and overlapping backing folders. It checks Linux mount records and the opened directory identities. A bind mount exposes a folder at another path. The check compares backing folders so that these aliases cannot bypass root separation. It keeps both caller handles open.

`checkArtifactRootRegistration` checks a proposed folder against all saved roots. It rejects changed saved directory identities, unavailable folders, symbolic links, and overlapping backing folders. It reopens the proposed path before returning its exact identity. Use this trusted function with `Catalog.artifacts.registerRoot`. The transaction serializes competing approvals and saves private paths separately from public records.

These checks follow opened directories on Linux. Other platforms remain unverified. Later file access must recheck the saved identity because filesystem changes can occur after registration.

The caller owns each returned file or directory handle. Close it after file operations finish. Failed transfers can leave partial files. Durable sessions must decide when to retry or remove them.

`createArtifactObject` takes an open directory and a UUID key. It creates a new private regular file and refuses existing entries. `openArtifactObject` reopens a key for reading only. Both refuse symbolic links, hard links, and path input. They use the open directory even when its original path changes.

These helpers do not grant access or mark files ready. The service must check current scope and saved transfer state before calling them. A caller must keep the directory open until its file operation finishes.

## Limits

The running Titan service uses the trusted root registration checker. API, MCP, and SDK calls can register roots and read stored metadata. The dashboard can register folders, search metadata, and select revision facts. File transfer operations remain disconnected. Startup checks, upload records, quotas, recovery, and S3 remain open. No complete artifact delivery is claimed.

Deadlines stop stream reads and refuse late file results. A pending filesystem call must settle before file cleanup finishes. Source cancellation cannot keep the reader lock when it rejects or never settles.

## Verification

```bash
bun test testing/unit/storage/bytes.test.ts testing/integration/storage
bun run test:mutation artifact-storage
bun test testing/e2e/server/package-guides.test.ts
```

The package guide producer checks real file writes, saved checksums, refused transfers, directory boundaries, root registration, and isolated Linux bind mounts. Its service journeys check root registration and seeded metadata through SDK, MCP, and HTTP. They check denied scope and hidden private paths before generating this page. These service journeys do not upload or download files.

## Test results

Producer: `package-storage`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- Artifact index reads retained user and project facts after reopening the catalog. Private paths and object keys stayed hidden.
- Root registration retained user and project folders after reopening the catalog. Reader and missing-project approval requests were refused.
- Index reads refused another user and a removed project member. These checks did not upload or download files through Titan.
- Real files passed bounded writes, partial writes, and stored checksum checks.
- Excess bytes and changed checksums were refused.
- Checked directory access refused symbolic links and stayed on an opened folder after its path changed.
- Opaque object keys used exclusive private writes and read-only revision reads. Symbolic and hard links were refused.
- Root identity checks refused nested directories and kept both caller handles open.
- Private Linux mount namespaces checked separate bind mounts and refused overlapping backing folders.
- File transfer operations are not connected to the service. Installed storage and full recovery checks remain open.
- HTTP, MCP, and SDK calls registered user and project roots and read seeded artifact metadata. Replies hid folder paths and object keys.
- Service calls refused reader approval, symbolic links, private user reads, and removed project members. These checks did not transfer file bytes.
- Wide and narrow browser pages registered user and project folders, searched seeded metadata, and selected revision facts. Reader and symbolic link approvals were refused.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.4.5.

Input SHA-256: `42e1c6bc6f80f5391462cb3f143baa5ea070622ed24221f1c78c73814f46b073`.

This output remains staged. The complete documentation gate has not passed.
