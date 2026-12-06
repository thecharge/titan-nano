import { SteeringOperations } from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export const SteeringMessages = {
  title: "Live steering",
  open: "Open a live swarm steering session with pinned agreement, participants, and plan steps.",
  direct:
    "Issue a steer, pause, resume, stop, redirect, or recalibrate directive with version guard.",
  ack: "Acknowledge or apply a retained steering directive on reconnect while fencing stale attempts.",
  inspect:
    "Inspect plan versus actual execution, agreement revisions, directives, and uncertain effects.",
  list: "List live steering sessions you own or participate in.",
  missing: "This steering session is not available.",
} as const;

export function steeringPage(rows: string, selected: string): string {
  return `<div class="layout"><section class="panel" aria-label="Steering sessions"><h2>Live steering</h2>${rows || "<p>No steering sessions yet.</p>"}</section><section aria-label="Steering controls">${selected}<section class="panel"><h2>Open steering session</h2><form class="run-controls" method="post" action="/dashboard/${SteeringOperations.open}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Title<input name="title" required maxlength="160"></label><label>Objective<textarea name="objective" required maxlength="16000"></textarea></label><label>Plan steps, one per line<textarea name="planSteps" required maxlength="8000"></textarea></label><button type="submit">Open session</button></form></section></section></div>`;
}

export function steeringRow(
  title: string,
  href: string,
  agreementRevision: number,
  directives: number,
): string {
  return `<article class="row"><div class="row-heading"><h3><a href="${escapeDashboard(href)}">${escapeDashboard(title)}</a></h3><span class="tag">Agreement v${agreementRevision}</span></div><p class="meta">${directives} directives</p></article>`;
}

export function steeringDetail(
  title: string,
  agreementRevision: number,
  objective: string,
  statusTag: string,
  directiveCount: number,
): string {
  return `<section class="panel" aria-label="Selected steering session"><div class="row-heading"><h2>${escapeDashboard(title)}</h2><span class="tag tag-${escapeDashboard(statusTag)}">${escapeDashboard(statusTag)}</span></div><p class="meta">Agreement v${agreementRevision} | ${directiveCount} directives</p><p>${escapeDashboard(objective)}</p></section>`;
}
