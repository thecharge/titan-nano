import { AdapterDeliveryModes, AdapterOperations, AdapterProviders } from "@titan/constants";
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

export function adaptersPage(connections: string, events: string, blueprints = ""): string {
  const providerOptions = AdapterProviders.map(
    (provider) =>
      `<option value="${escapeDashboard(provider)}">${escapeDashboard(provider)}</option>`,
  ).join("");
  const modeOptions = AdapterDeliveryModes.map(
    (mode) => `<option value="${escapeDashboard(mode)}">${escapeDashboard(mode)}</option>`,
  ).join("");
  const blueprintPanel = blueprints
    ? `<section class="panel" aria-label="Adaptable provider blueprints"><h2>Out-of-the-box adaptable components</h2><p>Add pre-configured GitHub, GitLab, Jira, or Slack components to your workspace catalog and wire them into workflows or automations.</p><div class="blueprint-grid">${blueprints}</div></section>`
    : "";
  return `<div class="detail-stack">${blueprintPanel}<div class="layout"><section class="panel" aria-label="Provider adapters"><h2>Provider adapters</h2><p>Connect GitHub, GitLab, Jira, or Slack providers with scoped tokens, webhook signature verification, and local host SSRF guards.</p>${connections || "<p>No provider adapters registered yet.</p>"}</section><section class="panel" aria-label="Verified adapter events"><h2>Verified webhook events</h2>${events || "<p>No verified webhook events yet.</p>"}</section></div><details class="panel create-panel"><summary>Register provider adapter</summary><form class="run-controls" method="post" action="/dashboard/${AdapterOperations.register}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><div class="form-grid"><label>Provider<select name="provider">${providerOptions}</select></label><label>Connection name<input name="name" required maxlength="160" placeholder="Local GitHub mock"></label><label>Instance URL<input name="instanceUrl" type="url" required placeholder="http://127.0.0.1:9000"></label><label>Declared version<input name="declaredVersion" value="2025-11" required maxlength="64"></label><label>Delivery mode<select name="deliveryMode">${modeOptions}</select></label><label>Webhook secret<input name="webhookSecret" type="password" required minlength="8" maxlength="160"></label><label>Access token<input name="accessToken" type="password" required minlength="4" maxlength="160"></label><label>Scopes (comma separated)<input name="scopes" value="issues:read,issues:write" required maxlength="512"></label></div><button type="submit">Register adapter</button></form></details></div>`;
}

export function adapterCard(
  id: string,
  revision: number,
  name: string,
  provider: string,
  version: string,
  mode: string,
  revoked: boolean,
  scopesCount: number,
): string {
  const tagClass = revoked ? "failed" : "accepted";
  const label = revoked ? "revoked" : "active";
  const revokeControl = revoked
    ? ""
    : `<div class="actions"><form method="post" action="/dashboard/${AdapterOperations.rotateToken}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><input type="hidden" name="connectionId" value="${escapeDashboard(id)}"><input type="hidden" name="expectedRevision" value="${revision}"><input type="hidden" name="revoke" value="true"><button type="submit" class="secondary">Revoke connection</button></form></div>`;
  return `<article class="row"><div class="row-heading"><h3>${escapeDashboard(name)}</h3><span class="tag tag-${tagClass}">${label}</span></div><p class="meta">${escapeDashboard(provider)} ${escapeDashboard(version)} | Mode ${escapeDashboard(mode)} | ${scopesCount} scopes | v${revision}</p>${revokeControl}</article>`;
}

export function adapterEventCard(
  provider: string,
  deliveryId: string,
  threadKey: string,
  externalActor: string,
): string {
  return `<article class="row"><div class="row-heading"><h3>${escapeDashboard(threadKey)}</h3><span class="tag tag-accepted">${escapeDashboard(provider)}</span></div><p class="meta">Delivery ${escapeDashboard(deliveryId)} | Actor ${escapeDashboard(externalActor)}</p></article>`;
}
