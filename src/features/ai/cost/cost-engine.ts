import { eq } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { users, creditTransactions, aiCostLedger, aiModels, featureFlags } from "@/db/schema";

export interface RecordUsageParams {
  userId: string;
  workspaceId?: string | null;
  projectId?: string | null;
  generationId?: string | null;
  providerSlug: string;
  modelIdentifier: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  creditCost: number; // e.g., 3 credits for full concept synthesis, 1 credit for section regen
  transactionDescription: string;
  cachedResponse?: boolean;
}

export class InsufficientCreditsError extends Error {
  public requiredCredits: number;
  public currentBalance: number;

  constructor(requiredCredits: number, currentBalance: number) {
    super(`Insufficient credits: Required ${requiredCredits}, but current balance is ${currentBalance}`);
    this.name = "InsufficientCreditsError";
    this.requiredCredits = requiredCredits;
    this.currentBalance = currentBalance;
  }
}

export class CostAuditingEngine {
  /**
   * Atomically deduct user credits and record structured token/USD cost ledger entry inside an ACID transaction.
   */
  public static async recordUsageAndDeductCredits(params: RecordUsageParams) {
    return await db.transaction(async (tx) => {
      // 1. Check user balance if credits are required
      const [userRecord] = await tx
        .select()
        .from(users)
        .where(eq(users.id, params.userId));

      const [devAccessFlag] = await tx
        .select()
        .from(featureFlags)
        .where(eq(featureFlags.flagKey, "unlimited_dev_access"));

      const isExempt = devAccessFlag ? devAccessFlag.isEnabledByDefault : true;
      const creditCost = isExempt ? 0 : params.creditCost;

      const currentBalance = userRecord?.creditBalance ?? 10;

      if (creditCost > 0 && currentBalance < creditCost) {
        throw new InsufficientCreditsError(creditCost, currentBalance);
      }

      // 2. Deduct credits if cost > 0
      if (creditCost > 0) {
        await tx
          .update(users)
          .set({ creditBalance: currentBalance - creditCost })
          .where(eq(users.id, params.userId));

        await tx.insert(creditTransactions).values({
          userId: params.userId,
          amount: -creditCost,
          transactionType: "AI_GEN",
          description: params.transactionDescription,
        });
      }

      // 3. Estimate USD cost based on model table or standard pricing defaults
      const [modelRecord] = await tx
        .select({ costPer1kTokens: aiModels.costPer1kTokens })
        .from(aiModels)
        .where(eq(aiModels.modelIdentifier, params.modelIdentifier));

      const ratePer1k = modelRecord?.costPer1kTokens ?? 0.015;
      const costUsd = parseFloat(((params.totalTokens / 1000) * ratePer1k).toFixed(6));

      // 4. Insert into immutable aiCostLedger
      const [ledgerEntry] = await tx
        .insert(aiCostLedger)
        .values({
          userId: params.userId,
          workspaceId: params.workspaceId || null,
          projectId: params.projectId || null,
          generationId: params.generationId || null,
          providerSlug: params.providerSlug,
          modelIdentifier: params.modelIdentifier,
          promptTokens: params.promptTokens,
          completionTokens: params.completionTokens,
          totalTokens: params.totalTokens,
          costUsd,
          cachedResponse: params.cachedResponse ?? false,
        })
        .returning();

      return {
        ledgerEntry,
        creditsConsumed: params.creditCost,
        remainingBalance: params.creditCost > 0 ? currentBalance - params.creditCost : currentBalance,
        costUsd,
      };
    });
  }
}
