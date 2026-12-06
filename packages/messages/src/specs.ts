import { SpecLimits, SpecOperations } from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export const SpecMessages = {
  title: "Specifications",
  create: "Create a native problem specification with immutable acceptance criteria inside Titan.",
  update:
    "Revise a specification with its expected version. Changed criteria invalidate prior approval.",
  transition: "Approve, supersede, or archive a native specification.",
  read: "Read a native specification and its current approval status.",
  list: "List native specifications in this workspace.",
  trace:
    "Trace a specification to its linked backlog entries, releases, and operational incidents.",
  backlogCreate: "Add a prioritized backlog item pinned to an approved specification revision.",
  backlogPrioritize:
    "Reorder a backlog item with an expected version and audit reason without dropping running work.",
  backlogDispatch:
    "Dispatch or complete a ready backlog item after checking dependencies and grants.",
  backlogList: "List prioritized backlog items for this workspace or a selected specification.",
  releasePrepare:
    "Prepare an evidence-bound release candidate requiring tests, proofs, documents, and challenge evidence.",
  incidentRecord: "Record an operational incident and create linked high-priority recovery work.",
  missing: "This specification or backlog item is not available.",
  blockedDispatch: "This backlog item is blocked by an unfinished dependency or missing grant.",
  specNotApproved: "Approve the specification before creating linked work or release candidates.",
  releaseBlocked:
    "Release candidates require passing tests, formal proofs, checked guides, and independent challenge evidence.",
  recoveryPrefix: "Recover: ",
  recoveryReason: "Operational incident recovery",
} as const;

export function specPage(rows: string, selected: string): string {
  if (selected) {
    return `<div class="detail-stack"><a class="back-link" href="${SpecLimits.href}">Back to specifications</a>${selected}</div>`;
  }
  return `<div class="detail-stack"><section class="panel" aria-label="Specification list"><h2>Native specifications</h2><p>Author specifications with acceptance criteria, approve them, and manage linked backlog items.</p>${rows || "<p>No specifications yet.</p>"}</section><details class="panel create-panel"><summary>New specification</summary><form class="run-controls" method="post" action="/dashboard/${SpecOperations.create}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Title<input name="title" required maxlength="160"></label><label>Summary<textarea name="summary" required maxlength="16000"></textarea></label><label>Acceptance criteria, one per line<textarea name="acceptanceCriteria" required maxlength="8000"></textarea></label><button type="submit">Create specification</button></form></details></div>`;
}

export function specRow(title: string, href: string, state: string, revision: number): string {
  return `<article class="row"><div class="row-heading"><h3><a href="${escapeDashboard(href)}">${escapeDashboard(title)}</a></h3><span class="tag tag-${escapeDashboard(state)}">${escapeDashboard(state)}</span></div><p class="meta">Version ${revision}</p></article>`;
}

export function specDetail(
  title: string,
  state: string,
  revision: number,
  summary: string,
  traceSummary: string,
  actions: string,
): string {
  return `<section class="panel" aria-label="Selected specification"><div class="row-heading"><h2>${escapeDashboard(title)}</h2><span class="tag tag-${escapeDashboard(state)}">${escapeDashboard(state)}</span></div><p class="meta">Version ${revision} | Backlog:Releases:Incidents ${escapeDashboard(traceSummary)}</p><p>${escapeDashboard(summary)}</p>${actions}</section>`;
}

export function specBacklogCard(
  specId: string,
  id: string,
  title: string,
  state: string,
  rank: number,
  revision: number,
): string {
  const nextComplete = state === "running" ? "true" : "false";
  const buttonLabel = state === "running" ? "Mark done" : "Dispatch work";
  const actionForm =
    state !== "done"
      ? `<form method="post" action="/dashboard/${SpecOperations.backlogDispatch}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><input type="hidden" name="specId" value="${escapeDashboard(specId)}"><input type="hidden" name="id" value="${escapeDashboard(id)}"><input type="hidden" name="expectedRevision" value="${revision}"><input type="hidden" name="complete" value="${nextComplete}"><button type="submit" class="secondary">${buttonLabel}</button></form>`
      : "";
  const tagClass = state === "done" ? "accepted" : state === "blocked" ? "failed" : "revising";
  return `<article class="row"><div class="row-heading"><h3>#${rank} ${escapeDashboard(title)}</h3><span class="tag tag-${tagClass}">${escapeDashboard(state)}</span></div><p class="meta">Version ${revision}</p><div class="actions">${actionForm}</div></article>`;
}

export function specActions(
  id: string,
  state: string,
  revision: number,
  backlogHtml: string,
): string {
  const approveForm =
    state === "draft"
      ? `<div class="actions"><form method="post" action="/dashboard/${SpecOperations.transition}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><input type="hidden" name="id" value="${escapeDashboard(id)}"><input type="hidden" name="expectedRevision" value="${revision}"><input type="hidden" name="action" value="approve"><button type="submit">Approve specification</button></form></div>`
      : "";
  const backlogCreateForm =
    state === "approved"
      ? `<details class="create-panel"><summary>Add backlog item</summary><form class="run-controls" method="post" action="/dashboard/${SpecOperations.backlogCreate}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><input type="hidden" name="specId" value="${escapeDashboard(id)}"><div class="form-grid"><label>Item title<input name="title" required maxlength="160"></label><label>Rank<input name="rank" type="number" min="1" max="1000" value="1" required></label><label>Rationale<input name="rationale" required maxlength="160" value="Deliver approved acceptance criteria"></label></div><button type="submit">Add backlog item</button></form></details>`
      : "";
  return `${approveForm}<section aria-label="Linked backlog"><h3>Linked backlog</h3>${backlogHtml || "<p>No backlog items yet.</p>"}${backlogCreateForm}</section>`;
}
