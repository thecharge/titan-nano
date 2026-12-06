import { SpecOperations } from "@titan/constants";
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
  return `<div class="layout"><section class="panel" aria-label="Specification list"><h2>Native specifications</h2>${rows || "<p>No specifications yet.</p>"}</section><section aria-label="Specification controls">${selected}<section class="panel"><h2>New specification</h2><form class="run-controls" method="post" action="/dashboard/${SpecOperations.create}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Title<input name="title" required maxlength="160"></label><label>Summary<textarea name="summary" required maxlength="16000"></textarea></label><label>Acceptance criteria, one per line<textarea name="acceptanceCriteria" required maxlength="8000"></textarea></label><button type="submit">Create specification</button></form></section></section></div>`;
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
  return `<section class="panel" aria-label="Selected specification"><div class="row-heading"><h2>${escapeDashboard(title)}</h2><span class="tag tag-${escapeDashboard(state)}">${escapeDashboard(state)}</span></div><p class="meta">Version ${revision} | ${escapeDashboard(traceSummary)}</p><p>${escapeDashboard(summary)}</p>${actions}</section>`;
}
