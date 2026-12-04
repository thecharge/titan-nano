import { RunOperations } from "@titan/constants";
import { escapeDashboard } from "./html.ts";
import { highlightDashboard } from "./markdown.ts";
export const RunMessages = {
  lostClaim:
    "The last claim expired after the attempt limit. Inspect the work before requesting another run.",
  events:
    "Read saved run changes with a replay cursor and current input access. Request an event stream for live changes.",
  claimLabel: "Claim task",
  renewLabel: "Extend claim",
  renew:
    "Extend your active task claim with its current session, token, and run version. Expired claims cannot be renewed.",
  finishLabel: "Save result",
  cancelLabel: "Cancel run",
  next: "Next page",
  noPersona: "No persona selected",
  expired: "Claim expired",
  noClaim: "No active claim",
  title: "Workflow runs",
  start:
    "Start a saved workflow with pinned skills and personas. Work waits for a connected harness; Titan does not execute instructions on the host.",
  read: "Read a saved run and its task claims, outputs, and history under current access.",
  list: "List your runs, including tasks that exhausted their retry limit.",
  claim:
    "Claim a ready task for this harness session. Expired claims can be replaced; every result needs the current claim token.",
  finish:
    "Report a task result with its current claim token. Successful reports are not independent review or release approval.",
  cancel:
    "Cancel a run you own. Later claims and results are refused. This does not undo external work.",
  missing: "The run or one of its pinned inputs is not available.",
  conflict: "The run changed, the task is not ready, or its claim expired. Read the run again.",
  capacity: "The active run limit has been reached.",
  historyFull:
    "The run has reached its saved change limit. Cancel it or finish its last task before starting more work.",
  bytesFull:
    "The run has reached its size limit. Cancel it or finish its last task before starting more work.",
  invalid: "Choose a nonempty workflow within the task limit.",
  retired: "The workflow or a linked item was removed. Choose active inputs for a new run.",
  limits:
    "Harnesses perform the work. Reports await independent review. Script execution, automatic scheduling, and release approval remain unfinished.",
} as const;

export function runPage(rows: string, selected: string, options: string, next: string): string {
  return `<p>${RunMessages.limits}</p><div class="layout"><section class="panel" aria-label="Saved workflow runs"><h2>Saved runs</h2>${rows || "<p>No runs yet.</p>"}${next}</section><section aria-label="Run controls">${selected}<section class="panel"><h2>Start a workflow</h2><form class="run-controls" method="post" action="/dashboard/${RunOperations.start}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Saved workflow<select name="workflow" required>${options}</select></label><label>Work brief<textarea name="brief" required maxlength="16000"></textarea></label><label>Participant user IDs, one per line<textarea name="participants" maxlength="2048"></textarea></label><button type="submit">Start workflow</button></form></section></section></div>`;
}
export function runOption(id: string, revision: number, title: string): string {
  return `<option value="${escapeDashboard(JSON.stringify({ id, revision }))}">${escapeDashboard(title)} / version ${revision}</option>`;
}
export function runTask(
  key: string,
  title: string,
  persona: string,
  state: string,
  attempts: number,
  owner: string,
  deadline: string,
  output: string,
  actions: string,
  preview: string,
): string {
  return `<article class="row"><h3>${escapeDashboard(key)}</h3><dl><dt>Skill</dt><dd>${escapeDashboard(title)}</dd><dt>Persona</dt><dd>${escapeDashboard(persona)}</dd><dt>State</dt><dd>${escapeDashboard(state)}</dd><dt>Attempts</dt><dd>${attempts}</dd><dt>Person and harness session</dt><dd>${escapeDashboard(owner)}</dd><dt>Claim deadline</dt><dd>${escapeDashboard(deadline)}</dd></dl>${output ? `<pre><code>${escapeDashboard(output)}</code></pre>` : "<p>No result yet.</p>"}<details><summary>Pinned instructions</summary>${preview}</details>${actions}</article>`;
}
export function runPanel(
  title: string,
  state: string,
  brief: string,
  steps: string,
  history: string,
  cancel: string,
  preview: string,
): string {
  return `<section class="panel" aria-label="Selected workflow run"><h2>${escapeDashboard(title)}</h2><p class="tag">${escapeDashboard(state)}</p><p>${escapeDashboard(brief)}</p><details><summary>Workflow diagram</summary>${preview}</details>${steps}<details><summary>Run history</summary><pre><code>${highlightDashboard(history, "json")}</code></pre></details>${cancel}</section>`;
}
export function runAction(action: string, label: string, fields: string): string {
  return `<form class="run-controls" method="post" action="/dashboard/${escapeDashboard(action)}">${fields}<button type="submit">${escapeDashboard(label)}</button></form>`;
}
export function runHidden(name: string, value: string | number): string {
  return `<input type="hidden" name="${escapeDashboard(name)}" value="${escapeDashboard(String(value))}">`;
}
export function runClaimFields(session: string): string {
  return `<label>Harness name<input name="harness" required maxlength="160" value="Local harness"></label><label>Harness session ID<input name="sessionId" required value="${escapeDashboard(session)}"></label><label>Claim time in seconds<input name="leaseSeconds" type="number" min="1" max="300" value="60" required></label>`;
}
export const runFinishFields =
  '<label>Result<select name="success"><option value="true">Work reported</option><option value="false">Attempt failed</option></select></label><label>Work result or failure details<textarea name="output" required maxlength="16000"></textarea></label>';

export const runRenewFields =
  '<label>Claim time in seconds<input name="leaseSeconds" type="number" min="1" max="300" value="60" required></label>';

export function runRow(title: string, href: string, state: string): string {
  return `<article class="row"><a href="${escapeDashboard(href)}">${escapeDashboard(title)}</a><p>${escapeDashboard(state)}</p></article>`;
}
