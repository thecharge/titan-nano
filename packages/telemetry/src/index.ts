import { ROOT_CONTEXT, SpanStatusCode, trace } from "@opentelemetry/api";
import { ExportResultCode } from "@opentelemetry/core";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { MeterProvider, PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics";
import { BatchSpanProcessor, TracerProvider } from "@opentelemetry/sdk-trace";
import { ProjectSettings, TelemetrySettings } from "@titan/constants";
import { TelemetryMessages } from "@titan/messages";
import {
  type Attributes,
  type Database,
  type ExportCallback,
  type Identity,
  type LogRecordExporter,
  type MetricData,
  type PushMetricExporter,
  type ReadableLogRecord,
  type ReadableSpan,
  type ResourceMetrics,
  type SpanExporter,
  type TelemetryContext,
  TelemetryWorkspaceSchema,
} from "@titan/types";

export { parseTelemetryContext } from "./context.ts";

export class Telemetry {
  private readonly traces: TracerProvider;
  private readonly metrics: MeterProvider;
  private readonly logs: LoggerProvider;
  private failures = 0;

  constructor(database: Database) {
    const failed = () => {
      this.failures += 1;
    };
    this.traces = new TracerProvider({
      spanProcessors: [
        new BatchSpanProcessor({
          exporter: spanExporter(database, failed),
          maxQueueSize: TelemetrySettings.queue,
          maxExportBatchSize: TelemetrySettings.batch,
          scheduledDelayMillis: TelemetrySettings.intervalMs,
          exportTimeoutMillis: TelemetrySettings.timeoutMs,
        }),
      ],
    });
    this.logs = new LoggerProvider({
      processors: [
        new BatchLogRecordProcessor({
          exporter: logExporter(database, failed),
          maxQueueSize: TelemetrySettings.queue,
          maxExportBatchSize: TelemetrySettings.batch,
          scheduledDelayMillis: TelemetrySettings.intervalMs,
          exportTimeoutMillis: TelemetrySettings.timeoutMs,
        }),
      ],
    });
    this.metrics = new MeterProvider({
      readers: [
        new PeriodicExportingMetricReader({
          exporter: metricExporter(database, failed),
          exportIntervalMillis: TelemetrySettings.intervalMs,
          exportTimeoutMillis: TelemetrySettings.intervalMs,
          maxExportBatchSize: TelemetrySettings.batch,
          cardinalityLimits: { default: TelemetrySettings.cardinality },
        }),
      ],
    });
  }

  async run<T>(
    identity: Identity,
    operation: string,
    work: () => Promise<T>,
    traceContext?: TelemetryContext,
  ): Promise<T> {
    const attributes = {
      workspaceId: identity.workspaceId,
      identityId: identity.identityId,
      contextId: identity.contextId ?? ProjectSettings.defaultContext,
      operation,
      ...(traceContext?.traceId ? { traceId: traceContext.traceId } : {}),
      ...(traceContext?.correlationId ? { correlationId: traceContext.correlationId } : {}),
      ...(traceContext?.rejectedSensitiveKeys
        ? { rejectedSensitiveKeys: traceContext.rejectedSensitiveKeys }
        : {}),
    };
    const span = this.traces
      .getTracer(TelemetrySettings.scope)
      .startSpan(operation, { attributes });
    const logger = this.logs.getLogger(TelemetrySettings.scope);
    const context = trace.setSpan(ROOT_CONTEXT, span);
    try {
      const result = await work();
      span.setStatus({ code: SpanStatusCode.OK });
      logger.emit({ body: TelemetryMessages.completed, attributes, context });
      return result;
    } catch (error) {
      span.setStatus({ code: SpanStatusCode.ERROR });
      logger.emit({ body: TelemetryMessages.failed, attributes, context });
      throw error;
    } finally {
      this.metrics
        .getMeter(TelemetrySettings.scope)
        .createCounter(TelemetrySettings.counter)
        .add(1, attributes);
      span.end();
    }
  }

  health() {
    return { exportFailures: this.failures };
  }

  async flush(): Promise<void> {
    await this.finish(false);
  }

  async shutdown(): Promise<void> {
    await this.finish(true);
  }

  private async finish(shutdown: boolean): Promise<void> {
    const errors: unknown[] = [];
    for (const provider of [this.traces, this.logs, this.metrics]) {
      try {
        await (shutdown ? provider.shutdown() : provider.forceFlush());
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length > 0) throw new AggregateError(errors, TelemetryMessages.exportFailed);
  }
}

function spanExporter(database: Database, failed: () => void): SpanExporter {
  return {
    export(spans, callback) {
      complete(writeSpans(database, spans), callback, failed);
    },
    async shutdown() {},
  };
}

async function writeSpans(database: Database, spans: ReadableSpan[]): Promise<void> {
  for (const span of spans) {
    await store(database, TelemetrySettings.trace, span.attributes, {
      ...span.spanContext(),
      name: span.name,
      status: span.status,
      startTime: span.startTime,
      duration: span.duration,
      attributes: span.attributes,
    });
  }
}

function logExporter(database: Database, failed: () => void): LogRecordExporter {
  return {
    export(logs, callback) {
      complete(writeLogs(database, logs), callback, failed);
    },
    async shutdown() {},
    async forceFlush() {},
  };
}

async function writeLogs(database: Database, logs: ReadableLogRecord[]): Promise<void> {
  for (const log of logs) {
    await store(database, TelemetrySettings.log, log.attributes, {
      body: log.body,
      attributes: log.attributes,
      spanContext: log.spanContext,
      time: log.hrTime,
    });
  }
}

function metricExporter(database: Database, failed: () => void): PushMetricExporter {
  return {
    export(metrics, callback) {
      complete(writeMetrics(database, metrics), callback, failed);
    },
    async shutdown() {},
    async forceFlush() {},
  };
}

async function writeMetrics(database: Database, metrics: ResourceMetrics): Promise<void> {
  const instruments = metrics.scopeMetrics.flatMap((scope) => scope.metrics);
  for (const metric of instruments) await writePoints(database, metric);
}

async function writePoints(database: Database, metric: MetricData): Promise<void> {
  for (const point of metric.dataPoints) {
    await store(database, TelemetrySettings.metric, point.attributes, {
      name: metric.descriptor.name,
      value: point.value,
      attributes: point.attributes,
      startTime: point.startTime,
      endTime: point.endTime,
    });
  }
}

async function store(
  database: Database,
  signal: string,
  attributes: Attributes,
  payload: unknown,
): Promise<void> {
  const workspaceId = TelemetryWorkspaceSchema.parse(attributes.workspaceId);
  const connection = await database.reserve();
  try {
    await connection.unsafe(TelemetrySettings.insert, [workspaceId, signal, payload]);
  } finally {
    connection.release();
  }
}

function complete(work: Promise<void>, callback: ExportCallback, failed: () => void): void {
  void work.then(
    () => callback({ code: ExportResultCode.SUCCESS }),
    () => {
      failed();
      callback({ code: ExportResultCode.FAILED });
    },
  );
}
