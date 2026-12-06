import { RunOperations } from "@titan/constants";
import { escapeDashboard } from "./html.ts";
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
  challengeLabel: "Submit challenge",
  arbitrateLabel: "Record decision",
  requestLabel: "Ask helper",
  answerLabel: "Answer request",
  acceptRunLabel: "Accept delivery",
  cancelLabel: "Cancel run",
  challenge:
    "Record an independent challenge check bound to the exact candidate hash. The builder cannot check their own work, even under another persona name.",
  arbitrate:
    "Record a Titan decision for a step or run under current evidence. Acceptance requires passing independent challenge evidence with no open refutation.",
  request: "Pause an active task and send a structured question with a deadline to a responder.",
  answer: "Answer an open helper request before its deadline so the waiting task can continue.",
  selfChallenge:
    "An author or earlier builder cannot act as an independent challenger for the same task.",
  arbitrationBlocked:
    "Acceptance requires current independent challenge evidence with no unresolved refutation.",
  counterexampleRequired: "A refuted challenge must include a reproducible counterexample.",
  requestExpired: "This helper request has expired or is already answered.",
  stop: "Stop a run you own without reading its inputs. This also works after input access changes. Saved results are not returned. External work is not undone.",
  executeChain:
    "Execute queued API, external MCP, script, and template steps in workflow DAG order with upstream data chaining.",
  executeChainLabel: "Run automated chain steps",
  missingBinding: "Workflow step is missing its pinned component, script, or template binding.",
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
    "Harnesses and local executors run saved tasks. Independent review and verification remain required before release approval.",
} as const;

export function runPage(rows: string, selected: string, options: string, next: string): string {
  return `<p>${RunMessages.limits}</p><div class="layout"><section class="panel" aria-label="Saved workflow runs"><h2>Saved runs</h2>${rows || "<p>No runs yet.</p>"}${next}</section><section aria-label="Run controls">${selected}<section class="panel"><h2>Start a workflow</h2><form class="run-controls" method="post" action="/dashboard/${RunOperations.start}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Saved workflow<select name="workflow" required>${options}</select></label><label>Work brief<textarea name="brief" required maxlength="16000"></textarea></label><label>Participant user IDs, one per line<textarea name="participants" maxlength="2048"></textarea></label><button type="submit">Start workflow</button></form></section><section class="panel"><h2>Stop a run by ID</h2><p>Use this when access to a saved input has changed. Only the run owner can stop it. This clears task claims. It does not undo work outside Titan.</p><form class="run-controls" method="post" action="/dashboard/${RunOperations.stop}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Run ID<input name="id" required></label><button type="submit">Stop run</button></form></section></section></div>`;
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
  return `<section class="panel" aria-label="Selected workflow run"><h2>${escapeDashboard(title)}</h2><p class="tag">${escapeDashboard(state)}</p><p>${escapeDashboard(brief)}</p><details><summary>Workflow diagram</summary>${preview}</details><section aria-label="Run audit log"><h3>Run audit log</h3><ol class="run-audit">${history}</ol></section>${steps}${cancel}</section>`;
}

const auditActions: ReadonlyMap<string, string> = new Map([
  [RunOperations.start, "Workflow started"],
  [RunOperations.claim, "Task claimed"],
  [RunOperations.renew, "Claim extended"],
  [RunOperations.finish, "Result saved"],
  [RunOperations.challenge, "Challenge recorded"],
  [RunOperations.arbitrate, "Decision recorded"],
  [RunOperations.request, "Helper asked"],
  [RunOperations.answer, "Helper answered"],
  [RunOperations.cancel, "Run cancelled"],
  [RunOperations.stop, "Run stopped"],
]);

export function runAuditEntry(
  action: string,
  timestamp: number,
  revision: number,
  actor: string,
  task: string | null,
  attempt: number,
): string {
  const time = new Date(timestamp).toISOString();
  const title = escapeDashboard(auditActions.get(action) ?? action);
  const assignment = task
    ? `<dt>Task</dt><dd>${escapeDashboard(task)}</dd><dt>Attempt</dt><dd>${attempt}</dd>`
    : "";
  return `<li><strong>${title}</strong> <time datetime="${time}">${time}</time><dl><dt>Run version</dt><dd>${revision}</dd><dt>Actor ID</dt><dd>${escapeDashboard(actor)}</dd>${assignment}</dl></li>`;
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

export const runChallengeFields =
  '<label>Verdict<select name="verdict"><option value="passed">Challenge passed</option><option value="refuted">Candidate refuted</option></select></label><label>Check command<input name="command" required maxlength="4096"></label><label>Observed evidence<textarea name="evidence" required maxlength="16000"></textarea></label><label>Counterexample (required if refuted)<textarea name="counterexample" maxlength="16000"></textarea></label>';

export const runArbitrateFields =
  '<label>Decision<select name="decision"><option value="accept">Accept</option><option value="revise">Request revision</option><option value="block">Block</option></select></label><label>Decision reason<textarea name="reason" required maxlength="16000"></textarea></label>';

export const runAcceptFields =
  '<input type="hidden" name="decision" value="accept"><label>Acceptance reason<textarea name="reason" required maxlength="16000"></textarea></label>';

export const runRequestFields =
  '<label>Question<textarea name="question" required maxlength="16000"></textarea></label><label>Responder user ID (optional)<input name="responderId"></label><label>Deadline in seconds<input name="deadlineSeconds" type="number" min="1" max="300" value="60" required></label>';

export const runAnswerFields =
  '<label>Answer<textarea name="answer" required maxlength="16000"></textarea></label>';

export function runChallengeSummary(
  digest: string | null,
  challenges: number,
  openRequests: number,
): string {
  const hash = digest
    ? `<dt>Candidate hash</dt><dd><code>${escapeDashboard(digest)}</code></dd>`
    : "";
  return `${hash}<dt>Challenges</dt><dd>${challenges}</dd><dt>Open requests</dt><dd>${openRequests}</dd>`;
}

export function runDeliverySummary(publicationState: string, challenges: number): string {
  return `<section class="panel" aria-label="Delivery packet"><h3>Delivery packet</h3><dl><dt>Publication state</dt><dd>${escapeDashboard(publicationState)}</dd><dt>Recorded challenges</dt><dd>${challenges}</dd></dl></section>`;
}

export function runRow(title: string, href: string, state: string): string {
  return `<article class="row"><a href="${escapeDashboard(href)}">${escapeDashboard(title)}</a><p>${escapeDashboard(state)}</p></article>`;
}
