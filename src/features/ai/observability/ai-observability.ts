import { db } from "@/db/drizzle";
import { aiAnalyticsMetrics } from "@/db/schema";

export interface ObservabilityLog {
  taskCode: string;
  providerSlug: string;
  modelIdentifier: string;
  latencyMs: number;
  tokensUsed: number;
  qualityScore: number;
  successFlag: boolean;
  repairCount?: number;
}

export class AIObservability {
  /**
   * Records detailed telemetry metrics for monitoring AI pipeline health.
   */
  public static async logExecution(log: ObservabilityLog): Promise<void> {
    try {
      await db.insert(aiAnalyticsMetrics).values({
        eventCode: log.taskCode,
        latencyMs: log.latencyMs,
        tokensUsed: log.tokensUsed,
        qualityScore: log.qualityScore,
        successFlag: log.successFlag,
        costUsd: parseFloat(((log.tokensUsed / 1000) * 0.002).toFixed(6)),
      });
    } catch (err) {
      console.error("[AIObservability] Failed to log telemetry:", err);
    }
  }
}
