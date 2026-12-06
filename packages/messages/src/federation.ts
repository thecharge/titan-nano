export const FederationMessages = {
  join: "Register a local or hosted Titan installation into an explicit organization hierarchy.",
  succeed: "Advance coordinator leadership with a strictly monotonic fenced term.",
  linkState: "Revoke, reconnect, or depart a federated Titan installation safely.",
  sync: "Synchronize provenance-preserving graph nodes with privacy, term, and quorum guards.",
  retract: "Retract a federated graph item and fence stale revoked copies across reconnects.",
  list: "List federated installations and synchronized graph records.",
  replicate:
    "Replicate shared federation graph records to a remote Titan peer over HTTP with trace propagation and term fencing.",
  incompatibleProtocol: "This installation's federation protocol version is incompatible.",
  hierarchyConflict: "This parent installation is missing or creates a conflicting hierarchy.",
  staleTerm: "This coordinator term is obsolete; fenced writes are refused.",
  linkRevoked: "This federated installation link is revoked or departed.",
  privateBoundary: "Private resources and private dependencies cannot be shared across federation.",
  quorumRequired: "Shared federated authority requires active quorum.",
  activeWorkLeave: "Finish or drain active work before departing the federation.",
  missing: "This federated node or graph record is not available.",
} as const;
