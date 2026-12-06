import { type Catalog, CatalogError } from "@titan/catalog";
import {
  ErrorCode,
  FederationLinkState,
  FederationOperations,
  FederationTransportSettings,
  GraphVisibility,
} from "@titan/constants";
import { FederationMessages } from "@titan/messages";
import {
  type FederationGraphRecord,
  type FederationReplicateOutcome,
  FederationReplicateOutcomeSchema,
  FederationReplicateSchema,
  type Identity,
} from "@titan/types";

async function pushSharedRecord(
  remoteOrigin: string,
  remoteNodeId: string,
  requestKey: string,
  traceparent: string,
  entry: FederationGraphRecord,
): Promise<boolean> {
  const endpoint = new URL(
    FederationTransportSettings.apiPrefix + FederationOperations.sync,
    remoteOrigin,
  );
  const response = await fetch(endpoint, {
    method: FederationTransportSettings.postMethod,
    headers: {
      [FederationTransportSettings.originHeader]: endpoint.origin,
      [FederationTransportSettings.contentTypeHeader]: FederationTransportSettings.jsonMime,
      [FederationTransportSettings.traceparentHeader]: traceparent,
    },
    body: JSON.stringify({
      requestKey:
        FederationTransportSettings.replicatePrefix +
        requestKey +
        FederationTransportSettings.separator +
        entry.id,
      nodeId: remoteNodeId,
      title: entry.title,
      visibility: entry.visibility,
      coordinatorTerm: entry.coordinatorTerm,
      cursor: entry.cursor,
    }),
    signal: AbortSignal.timeout(FederationTransportSettings.timeoutMs),
  });
  return response.ok;
}

export async function replicateToPeer(
  catalog: Catalog,
  identity: Identity,
  input: unknown,
): Promise<FederationReplicateOutcome> {
  const request = FederationReplicateSchema.parse(input);
  const state = await catalog.federation.list(identity, {});
  const localNode = state.nodes.find((node) => node.id === request.localNodeId);
  if (!localNode) throw new CatalogError(ErrorCode.missing, FederationMessages.missing);
  if (localNode.linkState !== FederationLinkState.connected)
    throw new CatalogError(ErrorCode.denied, FederationMessages.linkRevoked);
  const remoteOrigin = new URL(request.remotePeerOrigin).origin;
  const traceparent = request.traceparent ?? FederationTransportSettings.defaultTraceparent;
  let replicated = 0;
  let skippedPrivate = 0;
  let rejected = 0;
  for (const entry of state.graph) {
    if (entry.visibility !== GraphVisibility.shared || entry.retracted) {
      skippedPrivate += 1;
      continue;
    }
    const ok = await pushSharedRecord(
      remoteOrigin,
      request.remoteNodeId,
      request.requestKey,
      traceparent,
      entry,
    );
    if (ok) replicated += 1;
    else rejected += 1;
  }
  return FederationReplicateOutcomeSchema.parse({
    replicated,
    skippedPrivate,
    rejected,
    remoteOrigin,
    traceparent,
  });
}
