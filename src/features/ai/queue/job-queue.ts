import { eq } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { aiJobQueue, aiTaskTypes } from "@/db/schema";
import { ModelRoutingEngine } from "../routing/model-router";
import { AIGatewayService } from "../gateway/ai-gateway";
import { CostAuditingEngine } from "../cost/cost-engine";

export interface EnqueueJobParams {
  userId?: string | null;
  workspaceId?: string | null;
  projectId?: string | null;
  taskCode: string;
  payload: Record<string, any>;
}

export class AIJobQueueEngine {
  /**
   * Enqueue a background AI generation/processing task into the persistent `aiJobQueue` table.
   */
  public static async enqueueJob(params: EnqueueJobParams) {
    // Ensure taskType exists
    let [taskType] = await db
      .select()
      .from(aiTaskTypes)
      .where(eq(aiTaskTypes.taskCode, params.taskCode));

    if (!taskType) {
      [taskType] = await db
        .insert(aiTaskTypes)
        .values({
          taskCode: params.taskCode,
          description: `Auto-registered task type: ${params.taskCode}`,
        })
        .returning();
    }

    const [job] = await db
      .insert(aiJobQueue)
      .values({
        userId: params.userId || null,
        workspaceId: params.workspaceId || null,
        projectId: params.projectId || null,
        taskTypeId: taskType.id,
        payloadJson: JSON.stringify(params.payload),
        status: "PENDING",
      })
      .returning();

    // Trigger immediate background processing asynchronously without blocking calling request
    setTimeout(() => {
      AIJobQueueEngine.processJob(job.id).catch((err) => {
        console.error(`Async processing error for job ${job.id}:`, err);
      });
    }, 10);

    return job;
  }

  /**
   * Process a queued job using dynamic routing, gateway execution, and cost ledger recording.
   */
  public static async processJob(jobId: string): Promise<boolean> {
    const [job] = await db
      .select()
      .from(aiJobQueue)
      .where(eq(aiJobQueue.id, jobId));

    if (!job || (job.status !== "PENDING" && job.status !== "PROCESSING")) {
      return false;
    }

    // Mark processing and increment attempt count
    await db
      .update(aiJobQueue)
      .set({
        status: "PROCESSING",
        attempts: (job.attempts || 0) + 1,
      })
      .where(eq(aiJobQueue.id, jobId));

    try {
      const [taskType] = await db
        .select()
        .from(aiTaskTypes)
        .where(eq(aiTaskTypes.id, job.taskTypeId));

      const taskCode = taskType ? taskType.taskCode : "UI_GENERATION";
      const payload = JSON.parse(job.payloadJson);

      // 1. Resolve dynamic routing plan
      const routePlan = await ModelRoutingEngine.resolveRoute(taskCode);

      // 2. Prepare gateway request
      const primaryRequest = {
        ...routePlan.primaryRequest,
        messages: payload.messages,
        prompt: payload.prompt,
        inputPayload: payload.inputPayload || payload,
      };

      const fallbackRequest = routePlan.fallbackRequest
        ? {
            ...routePlan.fallbackRequest,
            messages: payload.messages,
            prompt: payload.prompt,
            inputPayload: payload.inputPayload || payload,
          }
        : undefined;

      // 3. Execute via AI Gateway
      const response = await AIGatewayService.execute(primaryRequest, fallbackRequest);

      if (!response.success) {
        throw new Error(response.error || "AI Gateway execution failed");
      }

      // 4. Record cost if user is attached
      if (job.userId) {
        await CostAuditingEngine.recordUsageAndDeductCredits({
          userId: job.userId,
          workspaceId: job.workspaceId,
          projectId: job.projectId,
          providerSlug: response.providerSlug,
          modelIdentifier: response.modelIdentifier,
          promptTokens: response.promptTokens,
          completionTokens: response.completionTokens,
          totalTokens: response.totalTokens,
          creditCost: payload.creditCost || 0,
          transactionDescription: `Async Job Execution (${taskCode})`,
        });
      }

      // 5. Mark job completed
      await db
        .update(aiJobQueue)
        .set({
          status: "COMPLETED",
          resultJson: JSON.stringify(response.outputJson || { text: response.outputText, imageUrl: response.outputImageUrl }),
          completedAt: new Date(),
        })
        .where(eq(aiJobQueue.id, jobId));

      return true;
    } catch (error: any) {
      console.error(`Job ${jobId} failed attempt ${job.attempts + 1}:`, error);

      const isFinalAttempt = (job.attempts || 0) >= 3;
      await db
        .update(aiJobQueue)
        .set({
          status: isFinalAttempt ? "FAILED" : "PENDING",
          errorMessage: error?.message || "Job processing failed",
        })
        .where(eq(aiJobQueue.id, jobId));

      return false;
    }
  }

  /**
   * Get the status and result of an asynchronous job.
   */
  public static async getJobStatus(jobId: string) {
    const [job] = await db
      .select()
      .from(aiJobQueue)
      .where(eq(aiJobQueue.id, jobId));
    return job || null;
  }
}
