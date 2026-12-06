import { escapeDashboard } from "./html.ts";

export const AdapterMessages = {
  title: "Adapters",
  register:
    "Register a GitHub, GitLab, Jira, or Slack adapter connection with scopes and webhook secret.",
  rotateToken: "Rotate or renew an adapter token, update scopes, or revoke installation consent.",
  webhookIngest:
    "Verify HMAC webhook signatures, enforce instance isolation, and deduplicate inbound events.",
  dispatch:
    "Dispatch authorized outbound write-back with expiry, revocation, scope, and conflict checks.",
  list: "List registered provider adapter connections (secrets redacted) and recorded events.",
  missing: "This adapter connection is not available.",
  badSignature: "Webhook signature verification failed.",
  instanceMismatch: "Inbound event instance URL does not match this adapter connection.",
  revokedOrExpired: "Adapter installation consent is revoked or its access token has expired.",
  missingScope: "Adapter connection does not hold the required authorization scope.",
  unmappedActor: "External actor is not mapped to an authorized workspace member.",
  rateLimited: "Provider adapter request was rate limited.",
  downstreamConflict: "Provider adapter rejected the requested workflow transition or update.",
} as const;

export function adaptersPage(connections: string, events: string): string {
  return `<div class="layout"><section class="panel" aria-label="Provider adapters"><h2>Provider adapters</h2>${connections || "<p>No provider adapters registered yet.</p>"}</section><section class="panel" aria-label="Verified adapter events"><h2>Verified webhook events</h2>${events || "<p>No verified webhook events yet.</p>"}</section></div>`;
}

export function adapterCard(
  name: string,
  provider: string,
  version: string,
  mode: string,
  revoked: boolean,
  scopesCount: number,
): string {
  const tagClass = revoked ? "failed" : "accepted";
  const label = revoked ? "revoked" : "active";
  return `<article class="row"><div class="row-heading"><h3>${escapeDashboard(name)}</h3><span class="tag tag-${tagClass}">${label}</span></div><p class="meta">${escapeDashboard(provider)} ${escapeDashboard(version)} | Mode ${escapeDashboard(mode)} | ${scopesCount} scopes</p></article>`;
}

export function adapterEventCard(
  provider: string,
  deliveryId: string,
  threadKey: string,
  externalActor: string,
): string {
  return `<article class="row"><div class="row-heading"><h3>${escapeDashboard(threadKey)}</h3><span class="tag tag-accepted">${escapeDashboard(provider)}</span></div><p class="meta">Delivery ${escapeDashboard(deliveryId)} | Actor ${escapeDashboard(externalActor)}</p></article>`;
}
