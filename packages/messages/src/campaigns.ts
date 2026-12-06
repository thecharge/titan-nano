import { CampaignOperations } from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export const CampaignMessages = {
  title: "Campaigns",
  create: "Create a campaign brief with pinned goal, rules, participants, and budget limit.",
  update:
    "Revise campaign rules or budget. Changed rules require renewed approval before dispatch.",
  approve: "Approve the current campaign brief revision. Owner approval activates dispatch.",
  reserve: "Reserve, settle, or release campaign budget atomically within the declared limit.",
  control: "Pause, resume, or stop a campaign. Resume reconciles active reservations first.",
  decide:
    "Record an evidence-based acceptance decision bound to candidate hash and independent checks.",
  read: "Read a campaign brief, budget, approvals, and decision.",
  list: "List campaigns you own or participate in.",
  missing: "This campaign is not available.",
  budgetExceeded: "This reservation exceeds the remaining campaign budget.",
  notActive: "The campaign must be approved and active before reserving budget.",
  evidenceRequired:
    "Campaign acceptance requires passing checks and an independent challenger distinct from the author.",
} as const;

export function campaignPage(rows: string, selected: string): string {
  return `<div class="layout"><section class="panel" aria-label="Campaign list"><h2>Campaigns</h2>${rows || "<p>No campaigns yet.</p>"}</section><section aria-label="Campaign controls">${selected}<section class="panel"><h2>New campaign</h2><form class="run-controls" method="post" action="/dashboard/${CampaignOperations.create}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Title<input name="title" required maxlength="160"></label><label>Repository<input name="repository" required maxlength="160" value="titan-workspace"></label><label>Goal<textarea name="goal" required maxlength="16000"></textarea></label><label>Acceptance rules, one per line<textarea name="acceptanceRules" required maxlength="8000"></textarea></label><label>Budget limit<input name="budgetLimit" type="number" min="1" max="1000000" value="100" required></label><button type="submit">Create campaign</button></form></section></section></div>`;
}

export function campaignRow(
  title: string,
  href: string,
  state: string,
  briefRevision: number,
): string {
  return `<article class="row"><div class="row-heading"><h3><a href="${escapeDashboard(href)}">${escapeDashboard(title)}</a></h3><span class="tag tag-${escapeDashboard(state)}">${escapeDashboard(state)}</span></div><p class="meta">Brief v${briefRevision}</p></article>`;
}

export function campaignDetail(
  title: string,
  state: string,
  briefRevision: number,
  goal: string,
  budgetSummary: string,
  actions: string,
): string {
  return `<section class="panel" aria-label="Selected campaign"><div class="row-heading"><h2>${escapeDashboard(title)}</h2><span class="tag tag-${escapeDashboard(state)}">${escapeDashboard(state)}</span></div><p class="meta">Brief revision ${briefRevision} | ${escapeDashboard(budgetSummary)}</p><p>${escapeDashboard(goal)}</p>${actions}</section>`;
}
