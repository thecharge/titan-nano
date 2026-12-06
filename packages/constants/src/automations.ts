export const AutomationActionKind = {
  script: "script",
  workflow: "workflow",
  harness: "harness",
  plugin: "plugin",
} as const;
export const AutomationActionKinds = [
  AutomationActionKind.script,
  AutomationActionKind.workflow,
  AutomationActionKind.harness,
  AutomationActionKind.plugin,
] as const;
export const ScheduleKind = {
  cron: "cron",
  interval: "interval",
  once: "once",
} as const;
export const ScheduleKinds = [ScheduleKind.cron, ScheduleKind.interval, ScheduleKind.once] as const;
export const DstPolicy = {
  skip: "skip",
  shift: "shift",
  first: "first",
  second: "second",
} as const;
export const DstPolicies = [
  DstPolicy.skip,
  DstPolicy.shift,
  DstPolicy.first,
  DstPolicy.second,
] as const;
export const DstAdjustment = {
  none: "none",
  shifted: "shifted",
  skipped: "skipped",
  repeated: "repeated",
} as const;
export const DstAdjustments = [
  DstAdjustment.none,
  DstAdjustment.shifted,
  DstAdjustment.skipped,
  DstAdjustment.repeated,
] as const;
export const MissedRunPolicy = {
  skip: "skip",
  catchUpOne: "catch_up_one",
  catchUpBounded: "catch_up_bounded",
} as const;
export const MissedRunPolicies = [
  MissedRunPolicy.skip,
  MissedRunPolicy.catchUpOne,
  MissedRunPolicy.catchUpBounded,
] as const;
export const EmulationMode = {
  preview: "preview",
  emulate: "emulate",
  liveTest: "live_test",
} as const;
export const EmulationModes = [
  EmulationMode.preview,
  EmulationMode.emulate,
  EmulationMode.liveTest,
] as const;
export const AutomationRunState = {
  requested: "requested",
  delivered: "delivered",
  acknowledged: "acknowledged",
  claimed: "claimed",
  running: "running",
  completed: "completed",
  failed: "failed",
  uncertain: "uncertain",
  cancelled: "cancelled",
} as const;
export const AutomationRunStates = [
  AutomationRunState.requested,
  AutomationRunState.delivered,
  AutomationRunState.acknowledged,
  AutomationRunState.claimed,
  AutomationRunState.running,
  AutomationRunState.completed,
  AutomationRunState.failed,
  AutomationRunState.uncertain,
  AutomationRunState.cancelled,
] as const;
export const AutomationOperations = {
  create: "automations.create",
  update: "automations.update",
  copy: "automations.copy",
  activate: "automations.activate",
  read: "automations.read",
  list: "automations.list",
  scheduleCreate: "schedules.create",
  scheduleUpdate: "schedules.update",
  schedulePreview: "schedules.preview",
  scheduleControl: "schedules.control",
  scheduleList: "schedules.list",
  signal: "automations.signal",
  admitDue: "automations.admit_due",
  emulate: "automations.emulate",
  runAction: "automations.run_action",
  runsList: "automations.runs",
} as const;
export const AutomationTools = {
  [AutomationOperations.create]: "automations_create",
  [AutomationOperations.update]: "automations_update",
  [AutomationOperations.copy]: "automations_copy",
  [AutomationOperations.activate]: "automations_activate",
  [AutomationOperations.read]: "automations_read",
  [AutomationOperations.list]: "automations_list",
  [AutomationOperations.scheduleCreate]: "schedules_create",
  [AutomationOperations.scheduleUpdate]: "schedules_update",
  [AutomationOperations.schedulePreview]: "schedules_preview",
  [AutomationOperations.scheduleControl]: "schedules_control",
  [AutomationOperations.scheduleList]: "schedules_list",
  [AutomationOperations.signal]: "automations_signal",
  [AutomationOperations.admitDue]: "automations_admit_due",
  [AutomationOperations.emulate]: "automations_emulate",
  [AutomationOperations.runAction]: "automations_run_action",
  [AutomationOperations.runsList]: "automations_runs",
} as const;
export const AutomationLimits = {
  view: "automations",
  href: "/dashboard?view=automations",
  idQuery: "&id=",
  defaultZone: "UTC",
  locale: "en-US",
  numeric: "numeric",
  twoDigit: "2-digit",
  shortWeekday: "short",
  hourCycle: "h23",
  weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as readonly string[],
  defaultCorrelation: "manual",
  partYear: "year",
  partMonth: "month",
  partDay: "day",
  partHour: "hour",
  partMinute: "minute",
  partWeekday: "weekday",
  cronProfile: "standard-5-field",
  cronFields: 5,
  maxPreview: 20,
  maxCatchUp: 5,
  maxAttempts: 10,
  maxCauseDepth: 8,
  maxTools: 16,
  maxGrants: 16,
  maxParticipants: 32,
  maxPayloadBytes: 16384,
  minIntervalSeconds: 60,
  maxIntervalSeconds: 2592000,
  maxScanMinutes: 525600,
  minuteMs: 60000,
  hourMs: 3600000,
  star: "*",
  slash: "/",
  comma: ",",
  dash: "-",
  space: " ",
  colon: ":",
  tSeparator: "T",
  zero: "0",
  extensionPattern: /^@|[?LW#]/i,
  whitespacePattern: /\s+/,
  injectionPattern:
    /\b(grant\s+admin|ignore\s+previous|read\s+private\s+workspace|escalate\s+privilege)\b/i,
  allowedToolchains: ["bun", "node", "python", "sql", "workflow", "harness", "mail-mock"] as const,
} as const;
export const AutomationSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_automation (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    owner_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
    enabled boolean NOT NULL DEFAULT false, record jsonb NOT NULL,
    PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_automation_schedule (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
      automation_id uuid NOT NULL, owner_id uuid NOT NULL,
      revision integer NOT NULL CHECK(revision>0), enabled boolean NOT NULL DEFAULT false,
      owner_generation integer NOT NULL DEFAULT 1 CHECK(owner_generation>0),
      record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_automation_signal (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), automation_id uuid NOT NULL,
      event_key text NOT NULL, digest text NOT NULL, receipt jsonb NOT NULL,
      PRIMARY KEY(workspace_id,automation_id,event_key));
    CREATE TABLE IF NOT EXISTS titan_automation_occurrence (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), schedule_id uuid NOT NULL,
      occurrence_key text NOT NULL, run_id uuid NOT NULL,
      PRIMARY KEY(workspace_id,schedule_id,occurrence_key));
    CREATE TABLE IF NOT EXISTS titan_automation_run (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
      automation_id uuid NOT NULL, owner_id uuid NOT NULL,
      revision integer NOT NULL CHECK(revision>0), state text NOT NULL,
      record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_automation_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));
    CREATE INDEX IF NOT EXISTS titan_automation_run_parent ON titan_automation_run(workspace_id,automation_id,id);
    CREATE INDEX IF NOT EXISTS titan_automation_schedule_parent ON titan_automation_schedule(workspace_id,automation_id,id);`,
  create: `INSERT INTO titan_automation(workspace_id,id,owner_id,revision,enabled,record)
    VALUES ($1,$2,$3,1,$4,$5::jsonb)`,
  update: `UPDATE titan_automation SET revision=$3,enabled=$4,record=$5::jsonb
    WHERE workspace_id=$1 AND id=$2`,
  read: `SELECT record FROM titan_automation WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  list: `SELECT record FROM titan_automation WHERE workspace_id=$1
    AND (owner_id=$2 OR record->'participants' ? $2::text OR record->'readers' ? $2::text)
    AND ($3::uuid IS NULL OR id>$3) ORDER BY id LIMIT $4`,
  scheduleCreate: `INSERT INTO titan_automation_schedule(workspace_id,id,automation_id,owner_id,revision,enabled,owner_generation,record)
    VALUES ($1,$2,$3,$4,1,$5,1,$6::jsonb)`,
  scheduleUpdate: `UPDATE titan_automation_schedule SET revision=$3,enabled=$4,owner_generation=$5,record=$6::jsonb
    WHERE workspace_id=$1 AND id=$2`,
  scheduleRead: `SELECT record FROM titan_automation_schedule WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  scheduleList: `SELECT record FROM titan_automation_schedule WHERE workspace_id=$1
    AND ($2::uuid IS NULL OR automation_id=$2)
    AND ($3::uuid IS NULL OR id>$3) ORDER BY id LIMIT $4`,
  signalRead: `SELECT digest,receipt FROM titan_automation_signal
    WHERE workspace_id=$1 AND automation_id=$2 AND event_key=$3`,
  signalSave: `INSERT INTO titan_automation_signal(workspace_id,automation_id,event_key,digest,receipt)
    VALUES ($1,$2,$3,$4,$5::jsonb)`,
  occurrenceSave: `INSERT INTO titan_automation_occurrence(workspace_id,schedule_id,occurrence_key,run_id)
    VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING run_id`,
  runCreate: `INSERT INTO titan_automation_run(workspace_id,id,automation_id,owner_id,revision,state,record)
    VALUES ($1,$2,$3,$4,1,$5,$6::jsonb)`,
  runUpdate: `UPDATE titan_automation_run SET revision=$3,state=$4,record=$5::jsonb
    WHERE workspace_id=$1 AND id=$2`,
  runRead: `SELECT record FROM titan_automation_run WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  runList: `SELECT record FROM titan_automation_run WHERE workspace_id=$1
    AND ($2::uuid IS NULL OR automation_id=$2)
    AND ($3::uuid IS NULL OR id>$3) ORDER BY id LIMIT $4`,
  replay: `SELECT digest,response FROM titan_automation_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_automation_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
