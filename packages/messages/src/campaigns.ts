import { CampaignControlActions, CampaignLimits, CampaignOperations } from "@titan/constants";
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
  if (selected) {
    return `<div class="detail-stack"><a class="back-link" href="${CampaignLimits.href}">Back to campaigns</a>${selected}</div>`;
  }
  return `<div class="detail-stack"><section class="panel" aria-label="Campaign list"><h2>Campaigns</h2><p>Pin a delivery brief, rules, and budget limit. Select a campaign to approve its brief or change its run state.</p>${rows || "<p>No campaigns yet.</p>"}</section><details class="panel create-panel"><summary>New campaign</summary><form class="run-controls" method="post" action="/dashboard/${CampaignOperations.create}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><div class="form-grid"><label>Title<input name="title" required maxlength="160"></label><label>Repository<input name="repository" required maxlength="160" value="titan-workspace"></label><label>Budget limit<input name="budgetLimit" type="number" min="1" max="1000000" value="100" required></label></div><label>Goal<textarea name="goal" required maxlength="16000"></textarea></label><label>Acceptance rules, one per line<textarea name="acceptanceRules" required maxlength="8000"></textarea></label><button type="submit">Create campaign</button></form></details></div>`;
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
  return `<section class="panel" aria-label="Selected campaign"><div class="row-heading"><h2>${escapeDashboard(title)}</h2><span class="tag tag-${escapeDashboard(state)}">${escapeDashboard(state)}</span></div><p class="meta">Brief revision ${briefRevision} | Budget spent:reserved:limit ${escapeDashboard(budgetSummary)}</p><p>${escapeDashboard(goal)}</p>${actions}</section>`;
}

export function campaignActions(id: string, state: string, revision: number): string {
  const approveForm =
    state === "draft"
      ? `<form method="post" action="/dashboard/${CampaignOperations.approve}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><input type="hidden" name="id" value="${escapeDashboard(id)}"><input type="hidden" name="expectedRevision" value="${revision}"><button type="submit">Approve brief</button></form>`
      : "";
  const controlOptions = CampaignControlActions.map(
    (action) => `<option value="${escapeDashboard(action)}">${escapeDashboard(action)}</option>`,
  ).join("");
  const controlForm =
    state !== "draft" && state !== "stopped"
      ? `<form class="actions" method="post" action="/dashboard/${CampaignOperations.control}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><input type="hidden" name="id" value="${escapeDashboard(id)}"><input type="hidden" name="expectedRevision" value="${revision}"><label>Campaign action<select name="action">${controlOptions}</select></label><button type="submit" class="secondary">Apply control</button></form>`
      : "";
  return `<div class="actions">${approveForm}${controlForm}</div>`;
}
