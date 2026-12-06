import {
  AutomationLimits,
  DstAdjustment,
  DstPolicy,
  ErrorCode,
  ScheduleKind,
} from "@titan/constants";
import { AutomationMessages } from "@titan/messages";
import type {
  DstAdjustmentValue,
  DstPolicyValue,
  ScheduleKindValue,
  ScheduleOccurrence,
  SchedulePreview,
  SchedulePreviewInput,
} from "@titan/types";
import { CatalogError } from "./validation.ts";

function invalid(): never {
  throw new CatalogError(ErrorCode.invalid, AutomationMessages.invalidSchedule);
}

function assertTimeZone(timeZone: string): void {
  try {
    new Intl.DateTimeFormat(AutomationLimits.locale, { timeZone }).format(new Date(0));
  } catch {
    invalid();
  }
}

function parseCronField(field: string, min: number, max: number): Set<number> {
  const values = new Set<number>();
  for (const part of field.split(AutomationLimits.comma)) {
    const pieces = part.split(AutomationLimits.slash);
    const rangePart = pieces[0];
    if (!rangePart || pieces.length > 2) invalid();
    const step = pieces[1] === undefined ? 1 : Number(pieces[1]);
    if (!Number.isInteger(step) || step < 1) invalid();
    addCronRange(rangePart, min, max, step, values);
  }
  if (values.size === 0) invalid();
  return values;
}

function addCronRange(
  rangePart: string,
  min: number,
  max: number,
  step: number,
  values: Set<number>,
): void {
  if (rangePart === AutomationLimits.star) {
    for (let value = min; value <= max; value += step) values.add(value);
    return;
  }
  const bounds = rangePart.split(AutomationLimits.dash);
  if (bounds.length > 2) invalid();
  const start = Number(bounds[0]);
  const end = bounds.length === 2 ? Number(bounds[1]) : start;
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < min || end > max || start > end)
    invalid();
  for (let value = start; value <= end; value += step) values.add(value);
}

function parseCron(expression: string) {
  if (AutomationLimits.extensionPattern.test(expression)) invalid();
  const fields = expression.trim().split(AutomationLimits.whitespacePattern);
  if (fields.length !== AutomationLimits.cronFields) invalid();
  return {
    minutes: parseCronField(fields[0] ?? AutomationLimits.star, 0, 59),
    hours: parseCronField(fields[1] ?? AutomationLimits.star, 0, 23),
    days: parseCronField(fields[2] ?? AutomationLimits.star, 1, 31),
    months: parseCronField(fields[3] ?? AutomationLimits.star, 1, 12),
    weekdays: parseCronField(fields[4] ?? AutomationLimits.star, 0, 6),
  };
}

function createFormatter(timeZone: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(AutomationLimits.locale, {
    timeZone,
    year: AutomationLimits.numeric,
    month: AutomationLimits.twoDigit,
    day: AutomationLimits.twoDigit,
    hour: AutomationLimits.twoDigit,
    minute: AutomationLimits.twoDigit,
    weekday: AutomationLimits.shortWeekday,
    hourCycle: AutomationLimits.hourCycle,
  });
}

function localParts(instantMs: number, formatter: Intl.DateTimeFormat) {
  const map = new Map(
    formatter.formatToParts(new Date(instantMs)).map((part) => [part.type, part.value]),
  );
  const year = map.get(AutomationLimits.partYear) ?? AutomationLimits.zero;
  const month = Number(map.get(AutomationLimits.partMonth) ?? AutomationLimits.zero);
  const day = Number(map.get(AutomationLimits.partDay) ?? AutomationLimits.zero);
  const hour = Number(map.get(AutomationLimits.partHour) ?? AutomationLimits.zero) % 24;
  const minute = Number(map.get(AutomationLimits.partMinute) ?? AutomationLimits.zero);
  const weekdayName =
    map.get(AutomationLimits.partWeekday) ?? AutomationLimits.weekdays[0] ?? AutomationLimits.zero;
  const weekday = AutomationLimits.weekdays.indexOf(weekdayName);
  const datePart = [year, pad(month), pad(day)].join(AutomationLimits.dash);
  const timePart = [pad(hour), pad(minute)].join(AutomationLimits.colon);
  const localTime = [datePart, timePart].join(AutomationLimits.tSeparator);
  return { month, day, hour, minute, weekday, localTime };
}

function pad(value: number): string {
  return String(value).padStart(2, AutomationLimits.zero);
}

function buildOccurrence(
  instantMs: number,
  timeZone: string,
  formatter: Intl.DateTimeFormat,
  dstAdjustment: DstAdjustmentValue,
): ScheduleOccurrence {
  const utcTime = new Date(instantMs).toISOString();
  const parts = localParts(instantMs, formatter);
  return {
    occurrenceKey: utcTime,
    localTime: parts.localTime,
    utcTime,
    timeZone,
    dstAdjustment,
  };
}

function previewCron(
  expression: string,
  timeZone: string,
  dstPolicy: DstPolicyValue,
  fromMs: number,
  count: number,
  untilMs?: number,
): ScheduleOccurrence[] {
  const parsed = parseCron(expression);
  const formatter = createFormatter(timeZone);
  const results: ScheduleOccurrence[] = [];
  const seenLocal = new Set<string>();
  const startMinute =
    Math.floor(fromMs / AutomationLimits.minuteMs) * AutomationLimits.minuteMs +
    AutomationLimits.minuteMs;
  for (let step = 0; step < AutomationLimits.maxScanMinutes && results.length < count; step++) {
    const instantMs = startMinute + step * AutomationLimits.minuteMs;
    if (untilMs !== undefined && instantMs > untilMs) break;
    const parts = localParts(instantMs, formatter);
    if (!matchesCron(parsed, parts)) continue;
    const repeated = seenLocal.has(parts.localTime);
    seenLocal.add(parts.localTime);
    if (repeated && dstPolicy === DstPolicy.first) continue;
    const prevParts = localParts(instantMs - AutomationLimits.minuteMs, formatter);
    const jumped = Math.abs(parts.hour - prevParts.hour) > 1 && prevParts.day === parts.day;
    const adjustment = repeated
      ? DstAdjustment.repeated
      : jumped
        ? DstAdjustment.shifted
        : DstAdjustment.none;
    if (jumped && dstPolicy === DstPolicy.skip) continue;
    results.push(buildOccurrence(instantMs, timeZone, formatter, adjustment));
  }
  return results;
}

function matchesCron(
  parsed: ReturnType<typeof parseCron>,
  parts: ReturnType<typeof localParts>,
): boolean {
  return (
    parsed.minutes.has(parts.minute) &&
    parsed.hours.has(parts.hour) &&
    parsed.days.has(parts.day) &&
    parsed.months.has(parts.month) &&
    parsed.weekdays.has(parts.weekday)
  );
}

export function validateScheduleSpec(
  kind: ScheduleKindValue,
  expression: string | null,
  intervalSeconds: number | null,
  runAt: string | null,
  timeZone: string,
): void {
  assertTimeZone(timeZone);
  if (kind === ScheduleKind.cron) {
    if (!expression) invalid();
    parseCron(expression);
    return;
  }
  if (kind === ScheduleKind.interval) {
    if (intervalSeconds === null || intervalSeconds < AutomationLimits.minIntervalSeconds)
      invalid();
    return;
  }
  if (!runAt || Number.isNaN(Date.parse(runAt))) invalid();
}

export function previewSchedule(input: SchedulePreviewInput, untilMs?: number): SchedulePreview {
  validateScheduleSpec(
    input.kind,
    input.expression,
    input.intervalSeconds,
    input.runAt,
    input.timeZone,
  );
  const fromMs = Date.parse(input.fromUtc);
  if (Number.isNaN(fromMs)) invalid();
  return {
    kind: input.kind,
    profile: AutomationLimits.cronProfile,
    timeZone: input.timeZone,
    dstPolicy: input.dstPolicy,
    occurrences: computeOccurrences(input, fromMs, untilMs),
  };
}

function computeOccurrences(
  input: SchedulePreviewInput,
  fromMs: number,
  untilMs?: number,
): ScheduleOccurrence[] {
  if (input.kind === ScheduleKind.cron && input.expression)
    return previewCron(
      input.expression,
      input.timeZone,
      input.dstPolicy,
      fromMs,
      input.count,
      untilMs,
    );
  const formatter = createFormatter(input.timeZone);
  if (input.kind === ScheduleKind.interval && input.intervalSeconds) {
    const out: ScheduleOccurrence[] = [];
    for (let idx = 1; idx <= input.count; idx++)
      out.push(
        buildOccurrence(
          fromMs + idx * input.intervalSeconds * 1000,
          input.timeZone,
          formatter,
          DstAdjustment.none,
        ),
      );
    return out;
  }
  const runMs = Date.parse(input.runAt ?? AutomationLimits.zero);
  return runMs >= fromMs
    ? [buildOccurrence(runMs, input.timeZone, formatter, DstAdjustment.none)]
    : [];
}
