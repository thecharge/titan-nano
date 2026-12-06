# Read library events

Titan stores library events in PostgreSQL with each library change. Each event records its sequence, workspace, author, action, entry, and version.

Call `events.read` through the HTTP API or Model Context Protocol (MCP). Send `after` as a decimal sequence string. Start with `0`. Send the returned `cursor` with the next call.

The API path is `/api/events.read`. Use a POST request with a JSON body. To receive server-sent events (SSE), set `Accept` to `text/event-stream`. To resume an SSE connection, set `Last-Event-ID` to the last received event sequence.

An SSE connection lasts at most 60 seconds. Reconnect with the last sequence. The server permits at most 32 open library event streams per server. It returns HTTP status 503 when this limit is reached.

Each page scans at most 100 stored events. A page can contain fewer visible events. Always advance to its returned cursor, including when its event list is empty.

Titan checks current membership on every page and filters private knowledge events. When access is revoked, an open stream emits `STREAM_CLOSED` and closes. A database error also closes the stream with this code. Resume after checking access and server health.

This guide covers library events. Conversation messages, retention gap recovery, distributed authentication, and links between Titan servers remain open delivery work.

## Test results

Producer: `catalog-event-replay`.

A catalog event remained readable after a server restart with the same PostgreSQL database.

An open SSE connection closed after its member lost access.

This run used synthetic local data. It did not qualify distributed authentication or conversation messaging.

Runtime: Bun 1.4.5.

Input SHA-256: `cd9974f4aa15b8f6b443cbff424438f571a3f9adfc71a2a99f4eab247c7d9504`.

This output remains staged. The complete documentation gate has not passed.
