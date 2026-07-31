import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { requireAuth } from "@/lib/middleware/auth-middleware";
import { AIGatewayService } from "@/features/ai/gateway/ai-gateway";
import { ModelRoutingEngine } from "@/features/ai/routing/model-router";
import { CostAuditingEngine } from "@/features/ai/cost/cost-engine";

/**
 * Unified AI Gateway API
 *
 * Three canonical public endpoints that abstract ALL provider details from the frontend.
 * The frontend only calls these endpoints; the backend routes to the optimal provider.
 *
 * POST /api/gateway/chat   — Text/code/reasoning tasks
 * POST /api/gateway/image  — Image generation via FLUX (NVIDIA NIM)
 * POST /api/gateway/code   — Code generation via Kimi K2 / DeepSeek (Groq)
 * GET  /api/gateway/status — Provider health dashboard
 * GET  /api/gateway/models — Supported models and task routing map
 */
const app = new Hono()

  /**
   * POST /api/gateway/chat
   *
   * General-purpose text, reasoning, copywriting, orchestration.
   * Routes to optimal provider based on taskCode.
   *
   * Body:
   *   taskCode   — e.g. "COPYWRITING", "UI_GENERATION", "ORCHESTRATION"
   *   prompt     — User message string
   *   messages   — Optional full message thread (overrides prompt)
   *   workspaceId — Optional for memory context
   */
  .post(
    "/chat",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        taskCode: z.string().default("ORCHESTRATION"),
        prompt: z.string().optional(),
        messages: z
          .array(
            z.object({
              role: z.enum(["system", "user", "assistant"]),
              content: z.string(),
            })
          )
          .optional(),
        workspaceId: z.string().optional(),
        projectId: z.string().optional(),
        image: z.string().optional(),
        stream: z.boolean().optional().default(false),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser");
      const userId = authUser?.id;
      const { taskCode, prompt, messages, workspaceId, projectId, image } = c.req.valid("json");

      try {
        const routePlan = await ModelRoutingEngine.resolveRoute(taskCode);

        const fullMessages = messages || [{ role: "user" as const, content: prompt || "" }];
        // Append image as a user message if provided (base64 data URL)
        if (image) {
          fullMessages.push({ role: "user" as const, content: image });
        }

        const primaryReq = {
          ...routePlan.primaryRequest,
          messages: fullMessages,
          prompt,
        };

        const fallbackReq = routePlan.fallbackRequest
          ? { ...routePlan.fallbackRequest, messages: fullMessages, prompt }
          : undefined;

        const res = await AIGatewayService.execute(primaryReq, fallbackReq);

        if (!res.success) {
          return c.json({ error: res.error || "AI Gateway chat failed" }, 500);
        }

        if (userId) {
          CostAuditingEngine.recordUsageAndDeductCredits({
            userId,
            workspaceId,
            projectId,
            providerSlug: res.providerSlug,
            modelIdentifier: res.modelIdentifier,
            promptTokens: res.promptTokens,
            completionTokens: res.completionTokens,
            totalTokens: res.totalTokens,
            creditCost: 0,
            transactionDescription: `Gateway chat (${taskCode})`,
          }).catch((e: any) => console.error("Cost audit error:", e));
        }

        return c.json({
          data: {
            text: res.outputText,
            json: res.outputJson,
            provider: res.providerSlug,
            model: res.modelIdentifier,
            tokens: {
              prompt: res.promptTokens,
              completion: res.completionTokens,
              total: res.totalTokens,
            },
            latencyMs: res.latencyMs,
            isFallback: res.isFallback ?? false,
          },
        });
      } catch (err: any) {
        console.error("[/api/gateway/chat] error:", err);
        return c.json({ error: err?.message || "Internal gateway error" }, 500);
      }
    }
  )

  /**
   * POST /api/gateway/image
   *
   * AI Image generation — routes to NVIDIA NIM FLUX by default.
   * Falls back to FLUX Dev if Schnell quota is exceeded.
   *
   * Body:
   *   prompt     — Image generation prompt
   *   style      — Optional style hint (e.g. "dark saas", "minimalist", "photorealistic")
   *   aspectRatio — Optional "16:9" | "1:1" | "9:16" | "4:3"
   */
  .post(
    "/image",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        prompt: z.string().min(3, "Prompt must be at least 3 characters"),
        style: z.string().optional(),
        aspectRatio: z.enum(["16:9", "1:1", "9:16", "4:3", "3:2"]).optional().default("16:9"),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser");
      const userId = authUser?.id;
      const { prompt, style, aspectRatio } = c.req.valid("json");

      try {
        const enhancedPrompt = style
          ? `${prompt}, style: ${style}, high quality, professional design`
          : `${prompt}, high quality, professional design`;

        const routePlan = await ModelRoutingEngine.resolveRoute("IMAGE_GENERATION");

        const primaryReq = {
          ...routePlan.primaryRequest,
          prompt: enhancedPrompt,
          inputPayload: { prompt: enhancedPrompt, aspect_ratio: aspectRatio },
        };

        const fallbackReq = routePlan.fallbackRequest
          ? { ...routePlan.fallbackRequest, prompt: enhancedPrompt, inputPayload: { prompt: enhancedPrompt, aspect_ratio: aspectRatio } }
          : undefined;

        const res = await AIGatewayService.execute(primaryReq, fallbackReq);

        if (!res.success) {
          return c.json({ error: res.error || "Image generation failed" }, 500);
        }

        if (userId) {
          CostAuditingEngine.recordUsageAndDeductCredits({
            userId,
            providerSlug: res.providerSlug,
            modelIdentifier: res.modelIdentifier,
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
            creditCost: 0,
            transactionDescription: `Gateway image gen: ${prompt.slice(0, 40)}`,
          }).catch((e: any) => console.error("Cost audit error:", e));
        }

        return c.json({
          data: {
            imageUrl: res.outputImageUrl,
            provider: res.providerSlug,
            model: res.modelIdentifier,
            latencyMs: res.latencyMs,
            isFallback: res.isFallback ?? false,
          },
        });
      } catch (err: any) {
        console.error("[/api/gateway/image] error:", err);
        return c.json({ error: err?.message || "Image generation gateway error" }, 500);
      }
    }
  )

  /**
   * POST /api/gateway/code
   *
   * Specialized code generation endpoint.
   * Routes to Groq Kimi K2 (fastest, free) with DeepSeek R1 fallback.
   *
   * Body:
   *   prompt      — Code generation task description
   *   language    — e.g. "typescript", "react", "css", "python"
   *   context     — Optional existing code context for refactoring/review
   *   mode        — "generate" | "review" | "refactor" | "explain"
   */
  .post(
    "/code",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        prompt: z.string().min(5, "Prompt must be at least 5 characters"),
        language: z.string().optional().default("typescript"),
        context: z.string().optional(),
        mode: z.enum(["generate", "review", "refactor", "explain"]).optional().default("generate"),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser");
      const userId = authUser?.id;
      const { prompt, language, context, mode } = c.req.valid("json");

      try {
        const taskCode = mode === "review" ? "CODE_REVIEW" : "CODE_GENERATION";

        const systemMessage = {
          role: "system" as const,
          content: `You are an expert ${language} developer for a professional design tool called Tig Design. 
Mode: ${mode}. Language: ${language}.
${mode === "generate" ? "Generate clean, production-ready, well-commented code." : ""}
${mode === "review" ? "Review the code for bugs, security issues, and performance problems. Return JSON: { issues: [], suggestions: [], score: 0-100 }." : ""}
${mode === "refactor" ? "Refactor the code for better readability, performance, and maintainability." : ""}
${mode === "explain" ? "Explain what this code does step by step in plain English." : ""}
${context ? `\nExisting code context:\n\`\`\`${language}\n${context}\n\`\`\`` : ""}`,
        };

        const userMessage = { role: "user" as const, content: prompt };

        const routePlan = await ModelRoutingEngine.resolveRoute(taskCode);
        const primaryReq = {
          ...routePlan.primaryRequest,
          messages: [systemMessage, userMessage],
          prompt,
        };
        const fallbackReq = routePlan.fallbackRequest
          ? { ...routePlan.fallbackRequest, messages: [systemMessage, userMessage], prompt }
          : undefined;

        const res = await AIGatewayService.execute(primaryReq, fallbackReq);

        if (!res.success) {
          return c.json({ error: res.error || "Code generation failed" }, 500);
        }

        if (userId) {
          CostAuditingEngine.recordUsageAndDeductCredits({
            userId,
            providerSlug: res.providerSlug,
            modelIdentifier: res.modelIdentifier,
            promptTokens: res.promptTokens,
            completionTokens: res.completionTokens,
            totalTokens: res.totalTokens,
            creditCost: 0,
            transactionDescription: `Gateway code ${mode}: ${prompt.slice(0, 40)}`,
          }).catch((e: any) => console.error("Cost audit error:", e));
        }

        return c.json({
          data: {
            code: res.outputText,
            review: res.outputJson,
            language,
            mode,
            provider: res.providerSlug,
            model: res.modelIdentifier,
            tokens: {
              prompt: res.promptTokens,
              completion: res.completionTokens,
              total: res.totalTokens,
            },
            latencyMs: res.latencyMs,
            isFallback: res.isFallback ?? false,
          },
        });
      } catch (err: any) {
        console.error("[/api/gateway/code] error:", err);
        return c.json({ error: err?.message || "Code gateway error" }, 500);
      }
    }
  )

  /**
   * GET /api/gateway/status
   * Provider health dashboard — shows which providers are healthy, degraded, or down.
   */
  .get("/status", async (c) => {
    const healthResults = await AIGatewayService.checkAllProvidersHealth();
    const circuitBreakers = AIGatewayService.getCircuitBreakerStatuses();

    return c.json({
      data: {
        providers: healthResults,
        circuitBreakers,
        timestamp: new Date().toISOString(),
      },
    });
  })

  /**
   * GET /api/gateway/models
   * Returns the current active model routing table for transparency/debugging.
   */
  .get("/models", async (c) => {
    const taskCodes = [
      "CODE_GENERATION",
      "CODE_REVIEW",
      "UI_GENERATION",
      "WIREFRAME_PLANNING",
      "IMAGE_GENERATION",
      "BG_REMOVAL",
      "COPYWRITING",
      "SEO_GENERATION",
      "ACCESSIBILITY_CHECK",
      "AI_CONCEPT_GENERATION",
      "ORCHESTRATION",
      "REQUIREMENT_ANALYSIS",
    ];

    const routes = await Promise.all(
      taskCodes.map(async (taskCode) => {
        const plan = await ModelRoutingEngine.resolveRoute(taskCode);
        return {
          taskCode,
          primary: {
            provider: plan.primaryRequest.providerSlug,
            model: plan.primaryRequest.modelIdentifier,
          },
          fallback: plan.fallbackRequest
            ? {
                provider: plan.fallbackRequest.providerSlug,
                model: plan.fallbackRequest.modelIdentifier,
              }
            : null,
          circuitBreakerTriggered: plan.circuitBreakerTriggered ?? false,
        };
      })
    );

    return c.json({ data: routes });
  });

export default app;
