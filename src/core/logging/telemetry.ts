import { ITelemetryLogger, ITelemetrySpan } from "../contracts";

/**
 * Standard structured logger entries format.
 */
export interface StructuredLogEntry {
  readonly timestamp: Date;
  readonly severity: "INFO" | "WARNING" | "ERROR";
  readonly message: string;
  readonly context?: Record<string, any>;
  readonly traceId?: string;
}

export interface MetricRecord {
  readonly name: string;
  readonly value: number;
  readonly tags?: Record<string, string>;
  readonly timestamp: Date;
}

/**
 * Concrete Telemetry logger conforming to ITelemetryLogger contract.
 * Supports structured logging, trace spans, metric records, and in-memory trace buffers.
 */
export class TelemetryLogger implements ITelemetryLogger {
  private activeTraceId: string | null = null;
  private logsBuffer: StructuredLogEntry[] = [];
  private metricsBuffer: MetricRecord[] = [];
  private maxBufferSize = 500;

  public logInfo(message: string, context?: Record<string, any>): void {
    this.writeLog({
      timestamp: new Date(),
      severity: "INFO",
      message,
      context,
      traceId: this.activeTraceId || undefined,
    });
  }

  public logWarning(message: string, context?: Record<string, any>): void {
    this.writeLog({
      timestamp: new Date(),
      severity: "WARNING",
      message,
      context,
      traceId: this.activeTraceId || undefined,
    });
  }

  public logError(message: string, error?: Error, context?: Record<string, any>): void {
    const errorContext = {
      ...(context || {}),
      errorMessage: error?.message,
      errorStack: error?.stack,
    };
    this.writeLog({
      timestamp: new Date(),
      severity: "ERROR",
      message,
      context: errorContext,
      traceId: this.activeTraceId || undefined,
    });
  }

  public recordMetric(name: string, value: number, tags?: Record<string, string>): void {
    const metric: MetricRecord = {
      name,
      value,
      tags,
      timestamp: new Date(),
    };
    this.metricsBuffer.push(metric);
    if (this.metricsBuffer.length > this.maxBufferSize) {
      this.metricsBuffer.shift();
    }

    console.log(`[METRIC] ${name}: ${value} | Tags: ${JSON.stringify(tags || {})}`);
  }

  public startTrace(spanName: string): ITelemetrySpan {
    const previousTraceId = this.activeTraceId;
    const newTraceId = crypto.randomUUID();
    this.activeTraceId = newTraceId;

    this.logInfo(`Trace span started: ${spanName}`, { traceId: newTraceId });

    return {
      end: () => {
        this.logInfo(`Trace span ended: ${spanName}`, { traceId: newTraceId });
        this.activeTraceId = previousTraceId;
      },
    };
  }

  public getRecentLogs(limit = 100): StructuredLogEntry[] {
    return this.logsBuffer.slice(-limit);
  }

  public getMetrics(): MetricRecord[] {
    return [...this.metricsBuffer];
  }

  public flush(): void {
    this.logsBuffer = [];
    this.metricsBuffer = [];
  }

  private writeLog(entry: StructuredLogEntry): void {
    this.logsBuffer.push(entry);
    if (this.logsBuffer.length > this.maxBufferSize) {
      this.logsBuffer.shift();
    }

    const output = `[${entry.severity}] ${entry.timestamp.toISOString()} | Msg: ${entry.message} | Context: ${JSON.stringify(entry.context || {})} | TraceID: ${entry.traceId || "None"}`;
    if (entry.severity === "ERROR") {
      console.error(output);
    } else if (entry.severity === "WARNING") {
      console.warn(output);
    } else {
      console.log(output);
    }
  }
}
