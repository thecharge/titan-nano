import { TelemetryContextLimits } from "@titan/constants";
import { type TelemetryContext, TelemetryContextSchema } from "@titan/types";

export function parseTelemetryContext(headers: Headers): TelemetryContext {
  const rawTrace = headers.get(TelemetryContextLimits.traceparentHeader)?.trim() ?? null;
  const match = rawTrace ? TelemetryContextLimits.traceparentPattern.exec(rawTrace) : null;
  const traceId = match?.[1] ?? null;
  const parentSpanId = match?.[2] ?? null;
  const baggage = parseBaggage(headers.get(TelemetryContextLimits.baggageHeader));
  return TelemetryContextSchema.parse({
    traceId,
    parentSpanId,
    correlationId: baggage.correlationId,
    rejectedSensitiveKeys: baggage.rejectedSensitiveKeys,
  });
}

function parseBaggage(raw: string | null) {
  let correlationId: string | null = null;
  let rejectedSensitiveKeys = 0;
  if (!raw) return { correlationId, rejectedSensitiveKeys };
  const pairs = raw
    .split(TelemetryContextLimits.baggageSeparator)
    .slice(0, TelemetryContextLimits.maxBaggagePairs);
  for (const pair of pairs) {
    const entry = splitBaggageEntry(pair);
    if (!entry) continue;
    if (TelemetryContextLimits.sensitiveKeyPattern.test(entry.key)) {
      rejectedSensitiveKeys += 1;
      continue;
    }
    if (entry.key === TelemetryContextLimits.correlationKey) {
      correlationId = entry.value.slice(0, TelemetryContextLimits.maxBaggageValueLength);
    }
  }
  return { correlationId, rejectedSensitiveKeys };
}

function splitBaggageEntry(pair: string) {
  const index = pair.indexOf(TelemetryContextLimits.equals);
  if (index <= 0) return null;
  const key = pair.slice(0, index).trim();
  const value = pair.slice(index + 1).trim();
  if (!key || !value) return null;
  return { key, value };
}
