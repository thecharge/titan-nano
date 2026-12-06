import { IngestionOperations } from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export const IngestionMessages = {
  title: "Ingestion",
  submit: "Submit source-grounded extraction candidates with provenance and coverage checks.",
  evaluate:
    "Run bounded formal, deterministic mutation, and strict evaluator checks on a candidate.",
  corroborate:
    "Group sources across shared origins and copy links to measure independent corroboration.",
  publish: "Publish a verified candidate into trusted retrieval under the current policy revision.",
  retract: "Retract a source and mark all dependent trusted claims stale.",
  read: "Read an ingestion candidate with full provenance, evaluation, and corroboration history.",
  list: "List ingestion candidates or trusted knowledge records.",
  missing: "This ingestion record is not available.",
  publishBlocked:
    "Candidate cannot become trusted knowledge because coverage, verification, policy, or source checks failed.",
} as const;

export function ingestionPage(rows: string, selected: string): string {
  return `<div class="layout"><section class="panel" aria-label="Ingestion candidates"><h2>Source-grounded ingestion</h2>${rows || "<p>No ingestion candidates yet.</p>"}</section><section aria-label="Ingestion controls">${selected}<section class="panel"><h2>Submit source candidate</h2><form class="run-controls" method="post" action="/dashboard/${IngestionOperations.submit}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Claim<textarea name="claim" required maxlength="16000"></textarea></label><label>Source origin<input name="origin" required maxlength="160" value="policy-doc"></label><label>Source excerpt<textarea name="excerpt" required maxlength="16000"></textarea></label><button type="submit">Submit candidate</button></form></section></section></div>`;
}

export function ingestionRow(claim: string, href: string, state: string, revision: number): string {
  return `<article class="row"><div class="row-heading"><h3><a href="${escapeDashboard(href)}">${escapeDashboard(claim.slice(0, 80))}</a></h3><span class="tag tag-${escapeDashboard(state)}">${escapeDashboard(state)}</span></div><p class="meta">Version ${revision}</p></article>`;
}

export function ingestionDetail(
  claim: string,
  state: string,
  coveragePassed: boolean,
  sourceCount: number,
): string {
  const coverage = coveragePassed ? "Coverage passed" : "Coverage failed";
  return `<section class="panel" aria-label="Selected ingestion candidate"><div class="row-heading"><h2>${escapeDashboard(state)}</h2><span class="tag tag-${escapeDashboard(state)}">${escapeDashboard(coverage)}</span></div><p class="meta">${sourceCount} linked sources</p><p>${escapeDashboard(claim)}</p></section>`;
}
