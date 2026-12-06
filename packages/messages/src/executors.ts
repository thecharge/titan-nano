import { ExecutorBackends, ExecutorOperations } from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export const ExecutorMessages = {
  title: "Executors",
  register: "Register or update a connected harness executor with capabilities and grants.",
  enqueue:
    "Enqueue a pinned durable executor task with file claims, dependency digest, and budget.",
  claim: "Claim a queued task from a connected executor with atomic lease and file-claim locks.",
  checkpoint: "Save a durable task checkpoint and renew an active executor lease.",
  complete:
    "Submit candidate commitment and command evidence with lease, budget, and dependency checks.",
  reconcile:
    "Reconcile shutdown, expired leases, uncertain attempts, and retained jobs on reconnect.",
  list: "List registered executors and durable executor jobs in the active workspace.",
  executorOffline: "This executor is offline or missing required capabilities or grants.",
  fileClaimConflict: "One or more requested file claims are already held by another active task.",
  staleLease: "This lease token is invalid or expired.",
  budgetExceeded: "Reported budget usage exceeds the pinned job budget limit.",
  missing: "This executor or job is not available.",
} as const;

export function executorsPage(executors: string, jobs: string): string {
  const backendOptions = ExecutorBackends.map(
    (backend) => `<option value="${escapeDashboard(backend)}">${escapeDashboard(backend)}</option>`,
  ).join("");
  return `<div class="detail-stack"><div class="layout"><section class="panel" aria-label="Connected executors"><h2>Connected executors</h2><p>Register coding-agent harnesses and local runners with explicit capabilities, grants, and lease heartbeats.</p>${executors || "<p>No connected executors yet.</p>"}</section><section class="panel" aria-label="Executor jobs"><h2>Executor jobs</h2>${jobs || "<p>No executor jobs yet.</p>"}</section></div><details class="panel create-panel"><summary>Register connected executor</summary><form class="run-controls" method="post" action="/dashboard/${ExecutorOperations.register}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><div class="form-grid"><label>Executor name<input name="name" required maxlength="160" placeholder="MacBook Codex runner"></label><label>Backend<select name="backend">${backendOptions}</select></label><label>Capabilities (comma separated)<input name="capabilities" value="code.edit,tests.run" maxlength="512"></label><label>Grants (comma separated)<input name="grants" value="workspace.write" maxlength="512"></label></div><button type="submit">Register executor</button></form></details></div>`;
}

export function executorCard(
  name: string,
  backend: string,
  status: string,
  capabilitiesCount: number,
  grantsCount: number,
): string {
  const tagClass = status === "online" ? "accepted" : "revising";
  return `<article class="row"><div class="row-heading"><h3>${escapeDashboard(name)}</h3><span class="tag tag-${tagClass}">${escapeDashboard(status)}</span></div><p class="meta">Backend ${escapeDashboard(backend)} | ${capabilitiesCount} capabilities | ${grantsCount} grants</p></article>`;
}

export function executorJobCard(
  title: string,
  state: string,
  fileClaimsCount: number,
  evidenceCount: number,
  reviewValid: boolean,
): string {
  const tagClass =
    state === "completed"
      ? "accepted"
      : state === "failed" || state === "invalidated"
        ? "failed"
        : "revising";
  const validity = reviewValid ? "review valid" : "needs review";
  return `<article class="row"><div class="row-heading"><h3>${escapeDashboard(title)}</h3><span class="tag tag-${tagClass}">${escapeDashboard(state)}</span></div><p class="meta">${fileClaimsCount} file claims | ${evidenceCount} evidence items | ${validity}</p></article>`;
}
