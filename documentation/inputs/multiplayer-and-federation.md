# Coordinate multiplayer reviews and multi-Titan MCP federation

Titan supports multi-person delivery with independent challengers and live HTTP/MCP federation across multiple running Titan installations.

## Multiplayer collaboration and challenged reviews

1. Add workspace members with explicit roles in **People and access**.
2. Use **Problem boards** to record hypotheses, evidence, and verdicts with optimistic revision guards.
3. Run workflows with independent review enabled: Titan refuses self-approval by the step author and records a separate challenger verdict.

## Multi-Titan MCP federation

1. Join local and hosted Titan installations under an organization hierarchy with explicit coordinator terms.
2. Call `federation.replicate` (or `federation_replicate` via MCP) to push active shared graph records from one live Titan server to peer Titan servers with W3C `traceparent` headers.
3. Private records and retracted records stay strictly local and never cross the wire.
4. When a peer advances its coordinator term after a partition, stale term writes from the old coordinator are refused.
5. Revoking a federated link blocks further outbound replication immediately.

{{results}}
