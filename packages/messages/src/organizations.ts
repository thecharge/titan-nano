import { escapeDashboard } from "./html.ts";

export const OrgMessages = {
  title: "Organizations",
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

export function orgsPage(accounts: string, catalog: string): string {
  return `<div class="layout"><section class="panel" aria-label="Organizations"><h2>Organizations</h2>${accounts || "<p>No organizations onboarded yet.</p>"}</section><section class="panel" aria-label="Product catalog"><h2>Product and plan catalog</h2>${catalog || "<p>No product catalog saved yet.</p>"}</section></div>`;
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
