import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { eq, and, desc, sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { 
  users, 
  featureFlags, 
  aiProviders, 
  aiModels, 
  aiTaskTypes, 
  aiModelRoutes, 
  providerHealth,
  aiCostLedger,
  aiAnalyticsMetrics
} from "@/db/schema";
import { requireAuth } from "@/lib/middleware/auth-middleware";

const app = new Hono()
  /**
   * Helper internal check to ensure current user is ADMIN
   */
  .use("*", requireAuth(), async (c, next) => {
    const auth = c.get("authUser");
    if (!auth?.id) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const [currentUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, auth.id));

    if (currentUser?.role !== "ADMIN") {
      return c.json({ error: "Forbidden: Admins only" }, 403);
    }
    await next();
  })

  /**
   * GET /api/admin-settings/configs
   * Returns all active feature flags, providers, models, and task routes.
   * Auto-seeds defaults if empty.
   */
  .get("/configs", async (c) => {
    try {
      // 1. Auto-seed if empty
      const existingFlags = await db.select().from(featureFlags);
      if (existingFlags.length === 0) {
        await db.insert(featureFlags).values([
          {
            flagKey: "unlimited_dev_access",
            description: "Grant unlimited credits & bypass billing gating for ADMIN roles.",
            isEnabledByDefault: true,
          },
          {
            flagKey: "prompt_caching",
            description: "Enable prompt and semantic caching to optimize costs.",
            isEnabledByDefault: true,
          },
          {
            flagKey: "self_correction_loop",
            description: "Enable self-correction loops when quality check is below threshold.",
            isEnabledByDefault: true,
          }
        ]);
      }

      const existingProviders = await db.select().from(aiProviders);
      if (existingProviders.length === 0) {
        const seededProviders = await db.insert(aiProviders).values([
          { name: "OpenAI", slug: "openai", apiKeyEnvVariable: "OPENAI_API_KEY", isActive: true },
          { name: "Anthropic", slug: "anthropic", apiKeyEnvVariable: "ANTHROPIC_API_KEY", isActive: true },
          { name: "Gemini", slug: "gemini", apiKeyEnvVariable: "GEMINI_API_KEY", isActive: true },
          { name: "Replicate", slug: "replicate", apiKeyEnvVariable: "REPLICATE_API_TOKEN", isActive: true }
        ]).returning();

        const openai = seededProviders.find(p => p.slug === "openai")!;
        const anthropic = seededProviders.find(p => p.slug === "anthropic")!;
        const gemini = seededProviders.find(p => p.slug === "gemini")!;
        const replicate = seededProviders.find(p => p.slug === "replicate")!;

        const seededModels = await db.insert(aiModels).values([
          { providerId: openai.id, modelIdentifier: "gpt-4o", displayName: "GPT-4o (Omni)", costPer1kTokens: 0.015, isDefault: true },
          { providerId: openai.id, modelIdentifier: "gpt-4o-mini", displayName: "GPT-4o Mini", costPer1kTokens: 0.002 },
          { providerId: openai.id, modelIdentifier: "gpt-4-turbo", displayName: "GPT-4 Turbo", costPer1kTokens: 0.03 },
          { providerId: openai.id, modelIdentifier: "o1-mini", displayName: "OpenAI o1 Mini", costPer1kTokens: 0.015 },
          { providerId: anthropic.id, modelIdentifier: "claude-3-5-sonnet-20241022", displayName: "Claude 3.5 Sonnet", costPer1kTokens: 0.015 },
          { providerId: gemini.id, modelIdentifier: "gemini-1.5-pro", displayName: "Gemini 1.5 Pro", costPer1kTokens: 0.007 },
          { providerId: gemini.id, modelIdentifier: "gemini-1.5-flash", displayName: "Gemini 1.5 Flash", costPer1kTokens: 0.001 },
          { providerId: replicate.id, modelIdentifier: "rembg", displayName: "Rembg Background Removal", costPer1kTokens: 0.02 },
          { providerId: replicate.id, modelIdentifier: "stable-diffusion-3", displayName: "Stable Diffusion 3", costPer1kTokens: 0.03 },
          { providerId: replicate.id, modelIdentifier: "flux-pro", displayName: "FLUX Pro (High Quality Hero)", costPer1kTokens: 0.05 },
          { providerId: replicate.id, modelIdentifier: "ideogram", displayName: "Ideogram (Logo Typography)", costPer1kTokens: 0.04 }
        ]).returning();

        const tasks = [
          { taskCode: "UI_GENERATION", description: "Generates semantic component layout trees" },
          { taskCode: "WIREFRAME_PLANNING", description: "Plans section hierarchies & wireframes" },
          { taskCode: "COPYWRITING", description: "Writes marketing copy & headlines" },
          { taskCode: "IMAGE_GENERATION", description: "Synthesizes images & hero illustrations" },
          { taskCode: "BG_REMOVAL", description: "Removes image backgrounds" }
        ];

        for (const t of tasks) {
          const [seededTask] = await db.insert(aiTaskTypes).values(t).returning();
          
          let primaryModelId = seededModels.find(m => m.modelIdentifier === "gpt-4o")!.id;
          let fallbackModelId: string | null = seededModels.find(m => m.modelIdentifier === "claude-3-5-sonnet-20241022")!.id;

          if (t.taskCode === "IMAGE_GENERATION") {
            primaryModelId = seededModels.find(m => m.modelIdentifier === "stable-diffusion-3")!.id;
            fallbackModelId = seededModels.find(m => m.modelIdentifier === "flux-pro")!.id;
          } else if (t.taskCode === "BG_REMOVAL") {
            primaryModelId = seededModels.find(m => m.modelIdentifier === "rembg")!.id;
            fallbackModelId = null;
          }

          await db.insert(aiModelRoutes).values({
            taskTypeId: seededTask.id,
            primaryModelId,
            fallbackModelId,
            temperature: 0.7,
            maxTokens: 4096,
            isActive: true
          });
        }
      }

      // Fetch fresh configs
      const flags = await db.select().from(featureFlags);
      const providers = await db.select().from(aiProviders);
      const models = await db.select().from(aiModels);
      
      const routes = await db
        .select({
          id: aiModelRoutes.id,
          taskCode: aiTaskTypes.taskCode,
          taskTypeId: aiModelRoutes.taskTypeId,
          primaryModelId: aiModelRoutes.primaryModelId,
          fallbackModelId: aiModelRoutes.fallbackModelId,
          temperature: aiModelRoutes.temperature,
          maxTokens: aiModelRoutes.maxTokens,
          isActive: aiModelRoutes.isActive,
        })
        .from(aiModelRoutes)
        .innerJoin(aiTaskTypes, eq(aiModelRoutes.taskTypeId, aiTaskTypes.id));

      return c.json({
        data: {
          flags,
          providers,
          models,
          routes
        }
      }, 200);

    } catch (error: any) {
      return c.json({ error: error.message || "Failed to load admin configs" }, 500);
    }
  })

  /**
   * POST /api/admin-settings/feature-flags
   * Update feature flag toggle state
   */
  .post(
    "/feature-flags",
    zValidator(
      "json",
      z.object({
        flagKey: z.string(),
        isEnabled: z.boolean(),
      })
    ),
    async (c) => {
      const { flagKey, isEnabled } = c.req.valid("json");
      try {
        const [updated] = await db
          .update(featureFlags)
          .set({ isEnabledByDefault: isEnabled })
          .where(eq(featureFlags.flagKey, flagKey))
          .returning();

        if (!updated) {
          return c.json({ error: "Feature flag not found" }, 404);
        }

        return c.json({ data: updated }, 200);
      } catch (error: any) {
        return c.json({ error: error.message || "Failed to toggle feature flag" }, 500);
      }
    }
  )

  /**
   * POST /api/admin-settings/model-routes
   * Update active routing parameters for task codes
   */
  .post(
    "/model-routes",
    zValidator(
      "json",
      z.object({
        routeId: z.string(),
        primaryModelId: z.string(),
        fallbackModelId: z.string().nullable().optional(),
        temperature: z.number().min(0).max(2).optional(),
        maxTokens: z.number().int().positive().optional(),
        isActive: z.boolean().optional(),
      })
    ),
    async (c) => {
      const { routeId, primaryModelId, fallbackModelId, temperature, maxTokens, isActive } = c.req.valid("json");
      
      const updates: any = {};
      if (primaryModelId !== undefined) updates.primaryModelId = primaryModelId;
      if (fallbackModelId !== undefined) updates.fallbackModelId = fallbackModelId;
      if (temperature !== undefined) updates.temperature = temperature;
      if (maxTokens !== undefined) updates.maxTokens = maxTokens;
      if (isActive !== undefined) updates.isActive = isActive;

      try {
        const [updated] = await db
          .update(aiModelRoutes)
          .set(updates)
          .where(eq(aiModelRoutes.id, routeId))
          .returning();

        if (!updated) {
          return c.json({ error: "Routing rule not found" }, 404);
        }

        return c.json({ data: updated }, 200);
      } catch (error: any) {
        return c.json({ error: error.message || "Failed to update model routes" }, 500);
      }
    }
  )

  /**
   * GET /api/admin-settings/analytics
   * Returns aggregated platform telemetry, model usage costs, latencies, and cache metrics
   */
  .get("/analytics", async (c) => {
    try {
      // 1. Fetch aggregate metrics from aiCostLedger
      const costMetrics = await db
        .select({
          providerSlug: aiCostLedger.providerSlug,
          modelIdentifier: aiCostLedger.modelIdentifier,
          totalTokens: sql<number>`CAST(SUM(${aiCostLedger.totalTokens}) AS INTEGER)`,
          totalCostUsd: sql<number>`SUM(${aiCostLedger.costUsd})`,
          cacheHits: sql<number>`CAST(SUM(CASE WHEN ${aiCostLedger.cachedResponse} = TRUE THEN 1 ELSE 0 END) AS INTEGER)`,
          totalRequests: sql<number>`CAST(COUNT(${aiCostLedger.id}) AS INTEGER)`
        })
        .from(aiCostLedger)
        .groupBy(aiCostLedger.providerSlug, aiCostLedger.modelIdentifier);

      // 2. Fetch quality metrics from aiAnalyticsMetrics
      const [qualityMetrics] = await db
        .select({
          avgQuality: sql<number>`AVG(${aiAnalyticsMetrics.qualityScore})`,
          avgLatency: sql<number>`AVG(${aiAnalyticsMetrics.latencyMs})`,
          successRate: sql<number>`SUM(CASE WHEN ${aiAnalyticsMetrics.successFlag} = TRUE THEN 1.0 ELSE 0.0 END) / COUNT(${aiAnalyticsMetrics.id})`,
          totalRuns: sql<number>`CAST(COUNT(${aiAnalyticsMetrics.id}) AS INTEGER)`
        })
        .from(aiAnalyticsMetrics);

      // 3. Fetch latest health metrics
      const healthLogs = await db
        .select()
        .from(providerHealth)
        .orderBy(desc(providerHealth.updatedAt))
        .limit(20);

      return c.json({
        data: {
          costMetrics: costMetrics || [],
          qualityMetrics: {
            avgQuality: qualityMetrics?.avgQuality || 0,
            avgLatency: qualityMetrics?.avgLatency || 0,
            successRate: qualityMetrics?.successRate || 0,
            totalRuns: qualityMetrics?.totalRuns || 0
          },
          healthLogs: healthLogs || []
        }
      }, 200);

    } catch (error: any) {
      return c.json({ error: error.message || "Failed to load telemetry analytics" }, 500);
    }
  });

export default app;
