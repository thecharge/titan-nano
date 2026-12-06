import { escapeDashboard } from "./html.ts";

export const ReliabilityMessages = {
  title: "Recovery",
  solveFormal: "Verify bounded propositional constraints inside an isolated solver subprocess.",
  registerContent:
    "Register content by scope and digest to avoid duplicates without cross-scope leaks.",
  mergePlan: "Create a reviewed and reversible merge plan with retained links and undo snapshot.",
  mergeApply: "Apply a planned merge after verifying its saved revision.",
  mergeUndo: "Reverse an applied merge back to its saved snapshot.",
  jobRecord: "Record a durable job failure attempt and move exhausted jobs to dead letter.",
  jobReplay: "Replay a failed or dead-letter job with grant checks and stable effect key.",
  jobsList: "List failed, dead-letter, and replayed jobs stored in PostgreSQL.",
  causeCheck: "Enforce saved cause chains and loop, depth, step, repeat, and time limits.",
  missing: "This merge plan or job is not available.",
  grantsRequired: "Caller does not hold the grants required to replay this job.",
  sameItem: "Source and target items in a merge plan must be distinct.",
} as const;

export function reliabilityPage(jobs: string): string {
  return `<section class="panel" aria-label="Failed and dead-letter jobs"><h2>Failed and dead-letter job recovery</h2><p>Durable failed jobs retain their stable effect key, attempt history, and grant checks across restarts.</p>${jobs || "<p>No failed or dead-letter jobs recorded.</p>"}</section>`;
}

export function deadLetterCard(
  title: string,
  state: string,
  effectKey: string,
  attempts: number,
  maxAttempts: number,
  lastError: string | null,
): string {
  const tagClass =
    state === "succeeded" ? "accepted" : state === "dead_letter" ? "failed" : "revising";
  const detail = lastError ? `<p>${escapeDashboard(lastError)}</p>` : "";
  return `<article class="row"><div class="row-heading"><h3>${escapeDashboard(title)}</h3><span class="tag tag-${tagClass}">${escapeDashboard(state)}</span></div><p class="meta">Effect ${escapeDashboard(effectKey)} | Attempts ${attempts}/${maxAttempts}</p>${detail}</article>`;
}
