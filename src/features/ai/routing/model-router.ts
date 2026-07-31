import { eq, and, desc } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { aiTaskTypes, aiModelRoutes, aiModels, aiProviders, providerHealth } from "@/db/schema";
import { AIGatewayRequest } from "../gateway/types";

export interface ResolvedRoutePlan {
  taskCode: string;
  primaryRequest: Omit<AIGatewayRequest, "messages" | "prompt" | "inputPayload">;
  fallbackRequest?: Omit<AIGatewayRequest, "messages" | "prompt" | "inputPayload">;
  circuitBreakerTriggered?: boolean;
}

export class ModelRoutingEngine {
  /**
   * Dynamically resolve the primary and fallback AI models for a specific task type.
   * Evaluates provider health and trips circuit breaker if primary provider errorRate is high.
   */
  public static async resolveRoute(taskCode: string): Promise<ResolvedRoutePlan> {
    // 1. Look up task type and route in database
    const [taskType] = await db
      .select()
      .from(aiTaskTypes)
      .where(eq(aiTaskTypes.taskCode, taskCode));

    if (taskType) {
      const [route] = await db
        .select()
        .from(aiModelRoutes)
        .where(
          and(
            eq(aiModelRoutes.taskTypeId, taskType.id),
            eq(aiModelRoutes.isActive, true)
          )
        );

      if (route) {
        // Fetch primary model & provider
        const [primaryModel] = await db
          .select({
            modelIdentifier: aiModels.modelIdentifier,
            providerSlug: aiProviders.slug,
          })
          .from(aiModels)
          .innerJoin(aiProviders, eq(aiModels.providerId, aiProviders.id))
          .where(eq(aiModels.id, route.primaryModelId));

        let fallbackPlan: Omit<AIGatewayRequest, "messages" | "prompt" | "inputPayload"> | undefined;
        if (route.fallbackModelId) {
          const [fallbackModel] = await db
            .select({
              modelIdentifier: aiModels.modelIdentifier,
              providerSlug: aiProviders.slug,
            })
            .from(aiModels)
            .innerJoin(aiProviders, eq(aiModels.providerId, aiProviders.id))
            .where(eq(aiModels.id, route.fallbackModelId));

          if (fallbackModel) {
            fallbackPlan = {
              providerSlug: fallbackModel.providerSlug as any,
              modelIdentifier: fallbackModel.modelIdentifier,
              temperature: route.temperature ?? 0.7,
              maxTokens: route.maxTokens ?? 4096,
            };
          }
        }

        if (primaryModel) {
          // Check circuit breaker status via latest health record
          const [health] = await db
            .select()
            .from(providerHealth)
            .where(eq(providerHealth.providerSlug, primaryModel.providerSlug))
            .orderBy(desc(providerHealth.updatedAt))
            .limit(1);

          const circuitBreakerTriggered = health && (health.status === "DOWN" || (health.errorRate ?? 0) >= 0.5);

          if (circuitBreakerTriggered && fallbackPlan) {
            console.warn(`Circuit Breaker tripped for provider (${primaryModel.providerSlug}). Promoting fallback to primary.`);
            return {
              taskCode,
              primaryRequest: fallbackPlan,
              circuitBreakerTriggered: true,
            };
          }

          return {
            taskCode,
            primaryRequest: {
              providerSlug: primaryModel.providerSlug as any,
              modelIdentifier: primaryModel.modelIdentifier,
              temperature: route.temperature ?? 0.7,
              maxTokens: route.maxTokens ?? 4096,
            },
            fallbackRequest: fallbackPlan,
            circuitBreakerTriggered: false,
          };
        }
      }
    }

    // 2. Default hardcoded fallback plan if database routes are not yet customized by admin
    return ModelRoutingEngine.getDefaultFallbackRoute(taskCode);
  }

  private static getDefaultFallbackRoute(taskCode: string): ResolvedRoutePlan {
    switch (taskCode) {
      // ──────────────────────────────────────────────
      // REQUIREMENT PLANNING & WIREFRAME PLANNING
      // ──────────────────────────────────────────────
      case "REQUIREMENT_PLANNING":
      case "WIREFRAME_PLANNING":
        return {
          taskCode,
          primaryRequest: {
            providerSlug: "github-models",
            modelIdentifier: "gpt-4o",
            temperature: 0.7,
            maxTokens: 4096,
            responseFormat: "json",
          },
          fallbackRequest: {
            providerSlug: "openrouter",
            modelIdentifier: "meta-llama/llama-3.3-70b-instruct",
            temperature: 0.7,
            maxTokens: 4096,
            responseFormat: "json",
          },
        };

      // ──────────────────────────────────────────────
      // VISION — SCREENSHOT & WIREFRAME ANALYSIS
      // ──────────────────────────────────────────────
      case "SCREENSHOT_ANALYSIS":
      case "WIREFRAME_ANALYSIS":
      case "PAGE_ELEMENT_DETECTION":
        return {
          taskCode,
          primaryRequest: {
            providerSlug: "github-models",
            modelIdentifier: "gpt-4o",
            temperature: 0.3,
            maxTokens: 4096,
            responseFormat: "json",
          },
          fallbackRequest: {
            providerSlug: "openrouter",
            modelIdentifier: "meta-llama/llama-3.2-11b-vision-instruct:free",
            temperature: 0.3,
            maxTokens: 4096,
            responseFormat: "json",
          },
        };

      // ──────────────────────────────────────────────
      // CODE GENERATION
      // ──────────────────────────────────────────────
      case "REACT_COMPONENT_GENERATION":
      case "CODE_GENERATION":
      case "COMPLEX_UI_GENERATION":
        return {
          taskCode,
          primaryRequest: {
            providerSlug: "github-models",
            modelIdentifier: "gpt-4o",
            temperature: 0.4,
            maxTokens: 8192,
          },
          fallbackRequest: {
            providerSlug: "groq",
            modelIdentifier: "moonshotai/kimi-k2-instruct",
            temperature: 0.5,
            maxTokens: 8192,
          },
        };

      // ──────────────────────────────────────────────
      // COPYWRITING / SEO
      // ──────────────────────────────────────────────
      case "COPYWRITING":
      case "SEO_GENERATION":
        return {
          taskCode,
          primaryRequest: {
            providerSlug: "groq",
            modelIdentifier: "llama-3.3-70b-versatile",
            temperature: 0.7,
            maxTokens: 4096,
            responseFormat: "json",
          },
          fallbackRequest: {
            providerSlug: "openrouter",
            modelIdentifier: "meta-llama/llama-3.3-70b-instruct",
            temperature: 0.7,
            maxTokens: 4096,
            responseFormat: "json",
          },
        };

      // ──────────────────────────────────────────────
      // DEFAULT ORCHESTRATION & CONCEPT GENERATION
      // ──────────────────────────────────────────────
      case "AI_CONCEPT_GENERATION":
      case "ORCHESTRATION":
      case "REQUIREMENT_ANALYSIS":
      default:
        return {
          taskCode,
          primaryRequest: {
            providerSlug: "github-models",
            modelIdentifier: "gpt-4o",
            temperature: 0.7,
            maxTokens: 4096,
            responseFormat: "json",
          },
          fallbackRequest: {
            providerSlug: "openrouter",
            modelIdentifier: "meta-llama/llama-3.3-70b-instruct",
            temperature: 0.7,
            maxTokens: 4096,
            responseFormat: "json",
          },
        };
    }
  }
}
