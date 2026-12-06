import {
  AutomationActionKinds,
  AutomationLimits,
  AutomationOperations,
  EmulationModes,
  ScheduleKinds,
} from "@titan/constants";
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

export function automationPage(
  rows: string,
  selected: string,
  next = "",
  targetOptions = "",
): string {
  if (selected) {
    return `<div class="detail-stack"><a class="back-link" href="${AutomationLimits.href}">Back to automations</a>${selected}</div>`;
  }
  const kindOptions = AutomationActionKinds.map(
    (kind) => `<option value="${escapeDashboard(kind)}">${escapeDashboard(kind)}</option>`,
  ).join("");
  const datalist = targetOptions
    ? `<datalist id="automation-target-options">${targetOptions}</datalist>`
    : "";
  return `<div class="detail-stack"><section class="panel" aria-label="Automations"><h2>Automations</h2><p>Attach scripts, workflows, or harness jobs to cron, interval, or event triggers. Select an automation to manage schedules, previews, triggers, emulation, and run history.</p>${rows || "<p>No automations yet.</p>"}${next}</section><details class="panel create-panel"><summary>New automation draft</summary><form class="run-controls" method="post" action="/dashboard/${AutomationOperations.create}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><div class="form-grid"><label>Title<input name="title" required maxlength="160"></label><label>Action kind<select name="actionKind">${kindOptions}</select></label><label>Target ID<input name="targetId" list="automation-target-options" required maxlength="160" placeholder="Choose or enter workflow, script, or component"></label><label>Grants (comma separated)<input name="grants" maxlength="512" placeholder="email.send, harness.run"></label></div>${datalist}<label>Purpose<textarea name="purpose" required maxlength="16000"></textarea></label><button type="submit">Create automation draft</button></form></details></div>`;
}

export function automationRow(
  title: string,
  href: string,
  enabled: boolean,
  revision: number,
  activeRevision: number | null,
  actionKind = "script",
): string {
  const status = enabled ? AutomationMessages.enabledLabel : AutomationMessages.disabledLabel;
  const tagClass = enabled ? "accepted" : "revising";
  const activeText = activeRevision === null ? "inactive" : `active v${activeRevision}`;
  return `<article class="row"><div class="row-heading"><h3><a href="${escapeDashboard(href)}">${escapeDashboard(title)}</a></h3><span class="tag tag-${tagClass}">${status}</span></div><p class="meta">Kind ${escapeDashboard(actionKind)} | Draft v${revision} | ${activeText}</p></article>`;
}

export function automationScheduleCard(
  id: string,
  automationId: string,
  title: string,
  kind: string,
  spec: string,
  timeZone: string,
  enabled: boolean,
  revision: number,
  ownerGeneration: number,
  previewLines: string,
): string {
  const tagClass = enabled ? "accepted" : "revising";
  const nextEnable = enabled ? "false" : "true";
  const toggleLabel = enabled ? "Disable schedule" : "Enable schedule";
  return `<article class="row"><div class="row-heading"><h3>${escapeDashboard(title)}</h3><span class="tag tag-${tagClass}">${enabled ? "enabled" : "disabled"}</span></div><p class="meta">${escapeDashboard(kind)} | ${escapeDashboard(spec)} | TZ ${escapeDashboard(timeZone)} | v${revision}</p>${previewLines}<div class="actions"><form method="post" action="/dashboard/${AutomationOperations.scheduleControl}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><input type="hidden" name="id" value="${escapeDashboard(id)}"><input type="hidden" name="automationId" value="${escapeDashboard(automationId)}"><input type="hidden" name="expectedRevision" value="${revision}"><input type="hidden" name="enabled" value="${nextEnable}"><button type="submit" class="secondary">${toggleLabel}</button></form><form method="post" action="/dashboard/${AutomationOperations.admitDue}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><input type="hidden" name="scheduleId" value="${escapeDashboard(id)}"><input type="hidden" name="automationId" value="${escapeDashboard(automationId)}"><input type="hidden" name="ownerGeneration" value="${ownerGeneration}"><button type="submit" class="secondary">Admit due runs now</button></form></div></article>`;
}

export function automationRunCard(
  id: string,
  state: string,
  triggerSource: string,
  attempts: number,
  output: string | null,
  error: string | null,
): string {
  const tagClass = state === "completed" ? "accepted" : state === "failed" ? "failed" : "revising";
  const detail = output
    ? `<pre>${escapeDashboard(output)}</pre>`
    : error
      ? `<p class="meta">Error: ${escapeDashboard(error)}</p>`
      : "";
  return `<article class="row"><div class="row-heading"><h3>Run ${escapeDashboard(id.slice(0, 8))}</h3><span class="tag tag-${tagClass}">${escapeDashboard(state)}</span></div><p class="meta">Trigger ${escapeDashboard(triggerSource)} | Attempts ${attempts}</p>${detail}</article>`;
}

export function automationDetail(
  id: string,
  title: string,
  purpose: string,
  actionKind: string,
  targetId: string,
  enabled: boolean,
  revision: number,
  activeRevision: number | null,
  schedulesHtml: string,
  runsHtml: string,
): string {
  const status = enabled ? AutomationMessages.enabledLabel : AutomationMessages.disabledLabel;
  const tagClass = enabled ? "accepted" : "revising";
  const activeText = activeRevision === null ? "none" : `v${activeRevision}`;
  const toggleEnable = enabled ? "false" : "true";
  const toggleLabel = enabled ? "Disable automation" : "Approve and enable automation";
  const scheduleOptions = ScheduleKinds.map(
    (kind) => `<option value="${escapeDashboard(kind)}">${escapeDashboard(kind)}</option>`,
  ).join("");
  const emulateOptions = EmulationModes.map(
    (mode) => `<option value="${escapeDashboard(mode)}">${escapeDashboard(mode)}</option>`,
  ).join("");
  return `<section class="panel" aria-label="Selected automation"><div class="row-heading"><h2>${escapeDashboard(title)}</h2><span class="tag tag-${tagClass}">${status}</span></div><p class="meta">Kind ${escapeDashboard(actionKind)} | Target ${escapeDashboard(targetId)} | Draft v${revision} | Active ${activeText}</p><p>${escapeDashboard(purpose)}</p><div class="actions"><form method="post" action="/dashboard/${AutomationOperations.activate}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><input type="hidden" name="id" value="${escapeDashboard(id)}"><input type="hidden" name="expectedRevision" value="${revision}"><input type="hidden" name="approveRevision" value="${revision}"><input type="hidden" name="enable" value="${toggleEnable}"><button type="submit">${toggleLabel}</button></form></div></section><section class="panel" aria-label="Schedules"><h2>Schedules and upcoming runs</h2>${schedulesHtml || "<p>No schedules attached yet.</p>"}<details class="create-panel"><summary>Attach cron or interval schedule</summary><form class="run-controls" method="post" action="/dashboard/${AutomationOperations.scheduleCreate}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><input type="hidden" name="automationId" value="${escapeDashboard(id)}"><div class="form-grid"><label>Schedule title<input name="title" required maxlength="160" placeholder="Weekday morning run"></label><label>Schedule kind<select name="kind">${scheduleOptions}</select></label><label>Cron expression<input name="expression" maxlength="160" placeholder="0 9 * * 1-5"></label><label>Interval seconds (for interval)<input name="intervalSeconds" type="number" min="60" max="86400" placeholder="3600"></label><label>Time zone<input name="timeZone" value="UTC" required maxlength="160"></label></div><button type="submit">Attach schedule</button></form></details></section><div class="layout"><section class="panel" aria-label="Send trigger signal"><h2>Send trigger signal</h2><form class="run-controls" method="post" action="/dashboard/${AutomationOperations.signal}"><input type="hidden" name="automationId" value="${escapeDashboard(id)}"><label>Source<input name="source" value="manual" required maxlength="160"></label><label>Event key<input name="eventKey" value="${crypto.randomUUID()}" required maxlength="160"></label><label>Payload<textarea name="payload" maxlength="4096">{}</textarea></label><button type="submit">Fire signal</button></form></section><section class="panel" aria-label="Emulate automation"><h2>Dry-run or emulate</h2><form class="run-controls" method="post" action="/dashboard/${AutomationOperations.emulate}"><input type="hidden" name="automationId" value="${escapeDashboard(id)}"><label>Mode<select name="mode">${emulateOptions}</select></label><button type="submit" class="secondary">Run checked test</button></form></section></div><section class="panel" aria-label="Automation runs"><h2>Automation run history</h2>${runsHtml || "<p>No runs recorded yet.</p>"}</section>`;
}
