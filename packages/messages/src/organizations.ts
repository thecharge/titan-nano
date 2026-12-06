import {
  FederationModes,
  FederationOperations,
  GraphVisibilities,
  OrgAccountKinds,
  OrgOperations,
} from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export const OrgMessages = {
  title: "Organizations and federation",
  catalogSave:
    "Save product, service, plan, and feature catalogs with dependency and exposure checks.",
  onboard: "Onboard a personal or company organization with seat limits and initial plan.",
  memberAction:
    "Manage invitations, seats, enrollment, delegation, workspace switching, and owner transfer.",
  billingApply:
    "Apply free or manual billing updates, duplicate-safe provider events, usage, and schedules.",
  lifecycle: "Run archive, export, legal hold, purge, and tombstone-safe point-in-time recovery.",
  read: "Read an organization account alongside the workspace product catalog.",
  list: "List onboarded organization accounts alongside the workspace product catalog.",
  unknownService: "A service dependency or plan references an unknown service.",
  serviceCycle: "Service dependencies must not contain a cycle.",
  privateExposure: "A public plan cannot include a private-only service.",
  seatLimitReached: "Organization seat limit has been reached.",
  lastOwner: "Cannot remove or demote the last active organization owner.",
  memberMissing: "This organization member is not enrolled.",
  budgetExceeded: "Usage delta exceeds the isolated organization budget limit.",
  holdActive: "Cannot purge items while a legal hold is active.",
  missing: "This organization account is not available.",
} as const;

export function orgsPage(
  accounts: string,
  catalog: string,
  federationNodes: string,
  federationGraph: string,
  orgOptions = "",
  nodeOptions = "",
): string {
  const kindOptions = OrgAccountKinds.map(
    (kind) => `<option value="${escapeDashboard(kind)}">${escapeDashboard(kind)}</option>`,
  ).join("");
  const modeOptions = FederationModes.map(
    (mode) => `<option value="${escapeDashboard(mode)}">${escapeDashboard(mode)}</option>`,
  ).join("");
  const visibilityOptions = GraphVisibilities.map(
    (vis) => `<option value="${escapeDashboard(vis)}">${escapeDashboard(vis)}</option>`,
  ).join("");
  const orgList = orgOptions
    ? `<datalist id="federation-org-options">${orgOptions}</datalist>`
    : "";
  const nodeList = nodeOptions
    ? `<datalist id="federation-node-options">${nodeOptions}</datalist>`
    : "";
  return `<div class="detail-stack"><div class="layout"><section class="panel" aria-label="Organizations"><h2>Organizations</h2>${accounts || "<p>No organizations onboarded yet.</p>"}<details class="create-panel"><summary>Onboard organization</summary><form class="run-controls" method="post" action="/dashboard/${OrgOperations.onboard}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><div class="form-grid"><label>Organization name<input name="name" required maxlength="160"></label><label>Account kind<select name="kind">${kindOptions}</select></label><label>Plan key<input name="planKey" value="team-standard" required maxlength="64"></label><label>Seat limit<input name="seatLimit" type="number" min="1" max="500" value="10" required></label></div><button type="submit">Create organization</button></form></details></section><section class="panel" aria-label="Product catalog"><h2>Product and plan catalog</h2>${catalog || "<p>No product catalog saved yet.</p>"}</section></div><div class="layout"><section class="panel" aria-label="Federated Titan nodes"><h2>MCP federation nodes</h2><p>Join independent local and hosted Titan servers under explicit coordinator terms. Private records stay local while shared graph records keep origin lineage.</p>${federationNodes || "<p>No federated Titan nodes joined yet.</p>"}<details class="create-panel"><summary>Join Titan node to federation</summary><form class="run-controls" method="post" action="/dashboard/${FederationOperations.join}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><div class="form-grid"><label>Organization ID<input name="orgId" list="federation-org-options" value="titan-org" required maxlength="160"></label><label>Node name<input name="name" required maxlength="160" placeholder="mac-local-node"></label><label>Federation mode<select name="mode">${modeOptions}</select></label><label>Coordinator<select name="isCoordinator"><option value="false">Member node</option><option value="true">Coordinator</option></select></label></div>${orgList}<button type="submit">Join federation</button></form></details></section><section class="panel" aria-label="Shared federation graph"><h2>Federated graph records</h2>${federationGraph || "<p>No federated graph records synced yet.</p>"}<details class="create-panel"><summary>Sync record to federation graph</summary><form class="run-controls" method="post" action="/dashboard/${FederationOperations.sync}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><div class="form-grid"><label>Origin node ID<input name="nodeId" list="federation-node-options" required maxlength="64" placeholder="Choose a joined Titan node"></label><label>Record title<input name="title" required maxlength="160"></label><label>Visibility<select name="visibility">${visibilityOptions}</select></label><label>Coordinator term<input name="coordinatorTerm" type="number" min="1" value="1" required></label></div>${nodeList}<button type="submit">Sync graph record</button></form></details></section></div></div>`;
}

export function federationNodeCard(
  id: string,
  name: string,
  orgId: string,
  mode: string,
  linkState: string,
  term: number,
  isCoordinator: boolean,
): string {
  const tagClass = linkState === "connected" ? "accepted" : "revising";
  const role = isCoordinator ? "coordinator" : "member";
  return `<article class="row"><div class="row-heading"><h3>${escapeDashboard(name)}</h3><span class="tag tag-${tagClass}">${escapeDashboard(linkState)}</span></div><p class="meta">ID ${escapeDashboard(id)} | Org ${escapeDashboard(orgId)} | ${escapeDashboard(mode)} | ${role} | term ${term}</p></article>`;
}

export function federationGraphCard(
  title: string,
  visibility: string,
  originNodeId: string,
  term: number,
  cursor: number,
  retracted: boolean,
): string {
  const tagClass = retracted ? "failed" : visibility === "shared" ? "accepted" : "revising";
  return `<article class="row"><div class="row-heading"><h3>${escapeDashboard(title)}</h3><span class="tag tag-${tagClass}">${retracted ? "retracted" : escapeDashboard(visibility)}</span></div><p class="meta">Origin ${escapeDashboard(originNodeId.slice(0, 8))} | term ${term} | cursor ${cursor}</p></article>`;
}

export function orgCard(
  name: string,
  kind: string,
  planKey: string,
  membersCount: number,
  seatLimit: number,
  usage: number,
  budget: number,
  legalHold: boolean,
): string {
  const tagClass = legalHold ? "revising" : "accepted";
  const label = legalHold ? "legal hold" : kind;
  return `<article class="row"><div class="row-heading"><h3>${escapeDashboard(name)}</h3><span class="tag tag-${tagClass}">${escapeDashboard(label)}</span></div><p class="meta">Plan ${escapeDashboard(planKey)} | Seats ${membersCount}/${seatLimit} | Budget ${usage}/${budget}</p></article>`;
}

export function orgCatalogCard(
  productName: string,
  revision: number,
  servicesCount: number,
  plansCount: number,
): string {
  return `<article class="row"><div class="row-heading"><h3>${escapeDashboard(productName)}</h3><span class="tag tag-accepted">v${revision}</span></div><p class="meta">${servicesCount} services | ${plansCount} plans</p></article>`;
}
