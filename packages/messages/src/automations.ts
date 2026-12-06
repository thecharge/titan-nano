import { AutomationOperations } from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export const AutomationMessages = {
  title: "Automations",
  create: "Create a disabled versioned automation draft with action target, tools, and grants.",
  update: "Update an automation draft without silently changing an active revision or running job.",
  copy: "Copy an automation into a separate disabled draft retaining source provenance.",
  activate: "Approve and enable or disable a checked automation revision without restarting Titan.",
  read: "Read one permitted automation definition and its active revision state.",
  list: "List permitted automations in the active workspace.",
  scheduleCreate:
    "Attach an independent schedule to an automation with explicit time zone and rules.",
  scheduleUpdate: "Update a schedule with expected revision guards.",
  schedulePreview: "Preview upcoming local and UTC instants using the execution calendar parser.",
  scheduleControl: "Enable or disable an independent schedule without altering manual signals.",
  scheduleList: "List schedules attached to permitted automations.",
  signal: "Send a checked manual or integration signal with durable event-key deduplication.",
  admitDue:
    "Atomically admit due schedule occurrences with ownership fencing and bounded catch-up.",
  emulate: "Preview, emulate with mocked boundaries, or run an authorized live test.",
  runAction: "Advance, retry, cancel, or reconcile an automation run with lease and effect guards.",
  runsList: "List automation runs with attempts, errors, and uncertain-effect status.",
  missing: "This automation or schedule is not available.",
  invalidSchedule: "This schedule expression, interval, date, or time zone is invalid.",
  missingTool: "Required execution tool or capability is unavailable for activation.",
  notReady: "This automation must be approved and enabled before admitting scheduled or live work.",
  forgedSignal: "This signal failed signature, grant, loop, or untrusted input checks.",
  emulationEscape: "Emulation cannot contact live services or bypass mocked boundaries.",
  liveTestDenied: "Live test execution requires explicit effect grants.",
  uncertainEffectBlocked: "Reconcile the uncertain external effect before repeating this action.",
  previewSummary: "Planned target binding verified without changing runtime state.",
  emulateSummary: "Emulated run completed within isolated mocked boundaries.",
  liveSummary: "Authorized live test completed with checked grants.",
  failedSummary: "Emulated action reported a failure.",
  enabledLabel: "enabled",
  disabledLabel: "disabled",
} as const;

export function automationPage(rows: string, selected: string): string {
  return `<div class="layout"><section class="panel" aria-label="Automations"><h2>Automations</h2>${rows || "<p>No automations yet.</p>"}</section><section aria-label="Automation controls">${selected}<section class="panel"><h2>New automation draft</h2><form class="run-controls" method="post" action="/dashboard/${AutomationOperations.create}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Title<input name="title" required maxlength="160"></label><label>Purpose<textarea name="purpose" required maxlength="16000"></textarea></label><label>Target ID<input name="targetId" required maxlength="160"></label><button type="submit">Create automation</button></form></section></section></div>`;
}

export function automationRow(
  title: string,
  href: string,
  enabled: boolean,
  revision: number,
  activeRevision: number | null,
): string {
  const status = enabled ? AutomationMessages.enabledLabel : AutomationMessages.disabledLabel;
  const tagClass = enabled ? "accepted" : "revising";
  const activeText = activeRevision === null ? "inactive" : `active v${activeRevision}`;
  return `<article class="row"><div class="row-heading"><h3><a href="${escapeDashboard(href)}">${escapeDashboard(title)}</a></h3><span class="tag tag-${tagClass}">${status}</span></div><p class="meta">Draft v${revision} | ${activeText}</p></article>`;
}

export function automationDetail(
  title: string,
  purpose: string,
  enabled: boolean,
  revision: number,
  activeRevision: number | null,
  scheduleCount: number,
  runCount: number,
): string {
  const status = enabled ? AutomationMessages.enabledLabel : AutomationMessages.disabledLabel;
  const tagClass = enabled ? "accepted" : "revising";
  const activeText = activeRevision === null ? "none" : `v${activeRevision}`;
  return `<section class="panel" aria-label="Selected automation"><div class="row-heading"><h2>${escapeDashboard(title)}</h2><span class="tag tag-${tagClass}">${status}</span></div><p class="meta">Draft v${revision} | Active ${activeText} | ${scheduleCount} schedules | ${runCount} runs</p><p>${escapeDashboard(purpose)}</p></section>`;
}
