import { z } from "zod";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { eq, desc } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { 
  users, 
  designCategories, 
  aiGenerations, 
  generationVersions, 
  projects,
  aiJobQueue,
  aiTaskTypes,
  featureFlags
} from "@/db/schema";
import { generateLayoutConcepts } from "@/features/ai/utils/concept-generator";
import { AIGatewayService } from "@/features/ai/gateway/ai-gateway";
import { ModelRoutingEngine } from "@/features/ai/routing/model-router";
import { ProjectMemoryEngine } from "@/features/ai/memory/memory-engine";
import { CostAuditingEngine } from "@/features/ai/cost/cost-engine";
import { AIJobQueueEngine } from "@/features/ai/queue/job-queue";
import { MultiAgentOrchestrator } from "@/features/ai/orchestrator";
import { TokenEngine } from "@/features/design-system/token-engine";
import { SemanticRenderer } from "@/features/editor/utils/semantic-renderer";
import { generateCategorySemanticTree } from "@/features/ai/compiler/category-tree-builder";
import { requireAuth } from "@/lib/middleware/auth-middleware";

const app = new Hono()
  .post(
    "/remove-bg",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        image: z.string(),
      }),
    ),
    async (c) => {
      try {
        const { image } = c.req.valid("json");
        const auth = c.get("authUser");
        const userId = auth?.token?.id || "anonymous";

        // Route through AI Gateway and Model Router
        const routePlan = await ModelRoutingEngine.resolveRoute("BG_REMOVAL");
        const primaryRequest = {
          ...routePlan.primaryRequest,
          prompt: image,
          inputPayload: { image },
        };

        const response = await AIGatewayService.execute(primaryRequest);

        if (!response.success) {
          throw new Error(response.error || "AI background removal failed");
        }

        if (auth?.token?.id) {
          await CostAuditingEngine.recordUsageAndDeductCredits({
            userId,
            providerSlug: response.providerSlug,
            modelIdentifier: response.modelIdentifier,
            promptTokens: response.promptTokens,
            completionTokens: response.completionTokens,
            totalTokens: response.totalTokens,
            creditCost: 0,
            transactionDescription: "AI Background Removal",
          }).catch((err) => console.error("Cost auditing error:", err));
        }

        return c.json({ data: response.outputImageUrl || response.outputText || "" });
      } catch (error: any) {
        console.error("AI remove-bg error:", error);
        return c.json({ error: error?.message || "AI background removal failed. Please check REPLICATE_API_TOKEN configuration." }, 500);
      }
    },
  )
  .post(
    "/generate-image",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        prompt: z.string(),
      }),
    ),
    async (c) => {
      try {
        const { prompt } = c.req.valid("json");
        const auth = c.get("authUser");
        const userId = auth?.token?.id || "anonymous";

        // Route through AI Gateway and Model Router
        const routePlan = await ModelRoutingEngine.resolveRoute("IMAGE_GENERATION");
        const primaryRequest = {
          ...routePlan.primaryRequest,
          prompt,
          inputPayload: { prompt },
        };

        const response = await AIGatewayService.execute(primaryRequest);

        if (!response.success) {
          throw new Error(response.error || "AI image generation failed");
        }

        if (auth?.token?.id) {
          await CostAuditingEngine.recordUsageAndDeductCredits({
            userId,
            providerSlug: response.providerSlug,
            modelIdentifier: response.modelIdentifier,
            promptTokens: response.promptTokens,
            completionTokens: response.completionTokens,
            totalTokens: response.totalTokens,
            creditCost: 0,
            transactionDescription: `AI Image Gen: ${prompt.slice(0, 30)}...`,
          }).catch((err) => console.error("Cost auditing error:", err));
        }

        return c.json({ data: response.outputImageUrl || response.outputText || "" });
      } catch (error: any) {
        console.error("AI generate-image error:", error);
        return c.json({ error: error?.message || "AI image generation failed. Please check REPLICATE_API_TOKEN configuration." }, 500);
      }
    },
  )
  .post(
    "/generate-concepts",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        categoryId: z.string(),
        wizardAnswers: z.record(z.string(), z.any()),
      }),
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const userId = auth.token.id;
      const workspaceId = (auth.token as any).workspaceId || null;

      const { categoryId, wizardAnswers } = c.req.valid("json");

      // 1. Look up category
      const [category] = await db
        .select()
        .from(designCategories)
        .where(eq(designCategories.id, categoryId));

      if (!category) {
        return c.json({ error: "Design category not found" }, 404);
      }

      // 2. Resolve task type
      let [taskType] = await db
        .select()
        .from(aiTaskTypes)
        .where(eq(aiTaskTypes.taskCode, "AI_CONCEPT_GENERATION"));
      if (!taskType) {
        [taskType] = await db
          .insert(aiTaskTypes)
          .values({
            taskCode: "AI_CONCEPT_GENERATION",
            description: "Multi-Agent background concept generation"
          })
          .returning();
      }

      // 3. Check dev bypass features and billing gating
      const [devAccessFlag] = await db
        .select()
        .from(featureFlags)
        .where(eq(featureFlags.flagKey, "unlimited_dev_access"));

      const [userRecord] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId));

      const isExempt = devAccessFlag ? devAccessFlag.isEnabledByDefault : true;
      const cost = isExempt ? 0 : (category.creditCostGen || 3);

      if (cost > 0 && (!userRecord || (userRecord.creditBalance ?? 10) < cost)) {
        return c.json({ 
          error: "Insufficient credits", 
          required: cost, 
          currentBalance: userRecord?.creditBalance ?? 0 
        }, 402);
      }

      // 4. Create pending background job
      const [job] = await db
        .insert(aiJobQueue)
        .values({
          userId,
          workspaceId,
          taskTypeId: taskType.id,
          payloadJson: JSON.stringify({ categoryId, wizardAnswers }),
          status: "PENDING",
        })
        .returning();

      // 5. Fire and forget the orchestrator pipeline asynchronously
      (async () => {
        try {
          await db
            .update(aiJobQueue)
            .set({ status: "PROCESSING", attempts: 1 })
            .where(eq(aiJobQueue.id, job.id));

          const prompt = `Generate responsive design layout concepts for brand: ${wizardAnswers.brandName || wizardAnswers.businessName || "New Startup"}. Industry: ${wizardAnswers.industry || "Tech"}. Target Audience: ${wizardAnswers.targetAudience || "General"}. Style Mood: ${wizardAnswers.visualMood || "Clean Minimalist"}.`;

          const result = await MultiAgentOrchestrator.executePipeline({
            userId,
            workspaceId,
            categoryId,
            userPrompt: prompt,
            wizardAnswersJson: wizardAnswers,
            jobId: job.id,
          });

          await db
            .update(aiJobQueue)
            .set({
              status: "COMPLETED",
              completedAt: new Date(),
              resultJson: JSON.stringify({ generationId: result.generationId, versions: result.versions })
            })
            .where(eq(aiJobQueue.id, job.id));

        } catch (error: any) {
          console.error("Async concept generation failed:", error);
          await db
            .update(aiJobQueue)
            .set({
              status: "FAILED",
              errorMessage: error?.message || "Job processing failed"
            })
            .where(eq(aiJobQueue.id, job.id));
        }
      })();

      return c.json({ data: { jobId: job.id } }, 200);
    },
  )
  .get(
    "/jobs/:id",
    verifyAuth(),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const id = c.req.param("id");
      const [job] = await db
        .select()
        .from(aiJobQueue)
        .where(eq(aiJobQueue.id, id));

      if (!job) {
        return c.json({ error: "Job not found" }, 404);
      }

      return c.json({ data: job }, 200);
    },
  )
  .post(
    "/jobs/:id/cancel",
    verifyAuth(),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const id = c.req.param("id");
      await db
        .update(aiJobQueue)
        .set({ status: "FAILED", errorMessage: "Cancelled by designer" })
        .where(eq(aiJobQueue.id, id));

      return c.json({ data: { success: true } }, 200);
    },
  )
  .get(
    "/generations/:id",
    verifyAuth(),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const id = c.req.param("id");

      const [gen] = await db
        .select()
        .from(aiGenerations)
        .where(eq(aiGenerations.id, id));

      if (!gen) {
        return c.json({ error: "Generation not found" }, 404);
      }

      const [category] = await db
        .select()
        .from(designCategories)
        .where(eq(designCategories.id, gen.categoryId));

      let versions = await db
        .select()
        .from(generationVersions)
        .where(eq(generationVersions.aiGenerationId, id))
        .orderBy(desc(generationVersions.versionLabel));

      // Self-Healing Guard: If generation has no versions (e.g. legacy/stuck record), synthesize fallback concepts immediately
      if (versions.length === 0 && gen.status !== "FAILED") {
        try {
          const wizardAnswers = gen.wizardAnswers ? JSON.parse(gen.wizardAnswers) : {};
          const fallbackBrand = wizardAnswers.brandName || wizardAnswers.company_name || wizardAnswers.businessName || "New Product";
          const fallbackValueProp = wizardAnswers.valueProp || wizardAnswers.tagline || "Automated responsive UI design and spatial layout synthesis";
          const fallbackCta = wizardAnswers.ctaText || "Get Started Free ->";

          const tokens = await TokenEngine.resolveWorkspaceTokens(null);
          const width = category?.defaultWidth || 1440;
          const height = category?.defaultHeight || 900;

          const treeA = generateCategorySemanticTree({
            categorySlug: category?.slug,
            categoryDomain: category?.domain,
            categoryName: category?.name,
            defaultWidth: width,
            defaultHeight: height,
            wizardAnswers,
            theme: "LIGHT",
          });

          const treeB = generateCategorySemanticTree({
            categorySlug: category?.slug,
            categoryDomain: category?.domain,
            categoryName: category?.name,
            defaultWidth: width,
            defaultHeight: height,
            wizardAnswers,
            theme: "DARK",
          });

          const treeC = generateCategorySemanticTree({
            categorySlug: category?.slug,
            categoryDomain: category?.domain,
            categoryName: category?.name,
            defaultWidth: width,
            defaultHeight: height,
            wizardAnswers,
            theme: "EDITORIAL",
          });

          const fabricA = SemanticRenderer.renderTreeToFabricJSON(treeA, tokens, width, height);
          const fabricB = SemanticRenderer.renderTreeToFabricJSON(treeB, tokens, width, height);
          const fabricC = SemanticRenderer.renderTreeToFabricJSON(treeC, tokens, width, height);

          await db
            .update(aiGenerations)
            .set({ status: "COMPLETED" })
            .where(eq(aiGenerations.id, id));

          versions = await db
            .insert(generationVersions)
            .values([
              { aiGenerationId: id, versionLabel: "Concept A - Clean Minimalist", json: JSON.stringify(fabricA) },
              { aiGenerationId: id, versionLabel: "Concept B - Obsidian Dark", json: JSON.stringify(fabricB) },
              { aiGenerationId: id, versionLabel: "Concept C - Vibrant Editorial", json: JSON.stringify(fabricC) }
            ])
            .returning();
          
          gen.status = "COMPLETED";
        } catch (err) {
          console.error("Self-healing generation synthesis error:", err);
        }
      }

      return c.json({
        data: {
          generation: gen,
          category,
          versions,
        },
      });
    },
  )
  .post(
    "/generations/:id/select",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        versionId: z.string(),
        projectName: z.string().optional(),
      }),
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const userId = auth.token.id;
      const genId = c.req.param("id");
      const { versionId, projectName } = c.req.valid("json");

      const [selectedVersion] = await db
        .select()
        .from(generationVersions)
        .where(eq(generationVersions.id, versionId));

      if (!selectedVersion || selectedVersion.aiGenerationId !== genId) {
        return c.json({ error: "Version not found or mismatch" }, 404);
      }

      const [gen] = await db
        .select()
        .from(aiGenerations)
        .where(eq(aiGenerations.id, genId));

      const [category] = await db
        .select()
        .from(designCategories)
        .where(eq(designCategories.id, gen.categoryId));

      // Create new project from the concept JSON
      const [newProject] = await db
        .insert(projects)
        .values({
          name: projectName || `${category?.name || "AI Concept"} - ${selectedVersion.versionLabel}`,
          userId,
          json: selectedVersion.json,
          width: category?.defaultWidth || 1440,
          height: category?.defaultHeight || 900,
          categoryId: category?.id,
          aiGenerationId: genId,
          activeVersionId: selectedVersion.id,
        })
        .returning();

      return c.json({ data: { projectId: newProject.id } });
    },
  )
  .post(
    "/regenerate-section",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        projectId: z.string(),
        prompt: z.string(),
        currentJson: z.string().optional(),
      }),
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const userId = auth.token.id;
      const workspaceId = (auth.token as any).workspaceId || null;
      const { projectId, prompt, currentJson } = c.req.valid("json");

      const cost = 1;

      try {
        // 1. Build Project Memory system prompt
        const systemPrompt = await ProjectMemoryEngine.buildSystemContextPrompt(workspaceId, `Regenerating section for user prompt: ${prompt}`);

        // 2. Resolve AI Model Route with circuit breaker
        const routePlan = await ModelRoutingEngine.resolveRoute("UI_GENERATION");
        const primaryRequest = {
          ...routePlan.primaryRequest,
          messages: [
            { role: "system" as const, content: systemPrompt },
            { role: "user" as const, content: `Generate a canvas section element block based on: ${prompt}` }
          ],
        };
        const fallbackRequest = routePlan.fallbackRequest
          ? {
              ...routePlan.fallbackRequest,
              messages: [
                { role: "system" as const, content: systemPrompt },
                { role: "user" as const, content: `Generate a canvas section element block based on: ${prompt}` }
              ],
            }
          : undefined;

        // 3. Execute via AI Gateway
        const gatewayRes = await AIGatewayService.execute(primaryRequest, fallbackRequest);

        // 4. Deduct credit and record usage
        const costResult = await CostAuditingEngine.recordUsageAndDeductCredits({
          userId,
          workspaceId,
          projectId,
          providerSlug: gatewayRes.providerSlug,
          modelIdentifier: gatewayRes.modelIdentifier,
          promptTokens: gatewayRes.promptTokens,
          completionTokens: gatewayRes.completionTokens,
          totalTokens: gatewayRes.totalTokens,
          creditCost: cost,
          transactionDescription: `AI Section Regeneration: ${prompt.slice(0, 40)}...`,
          cachedResponse: gatewayRes.cached,
        });

        // Parse existing canvas JSON and add/update section
        let parsed = { version: "5.3.0", objects: [] as any[] };
        try {
          if (currentJson) parsed = JSON.parse(currentJson);
        } catch (e) {
          // use default
        }

        const newSectionY = parsed.objects.length > 0
          ? Math.max(...parsed.objects.map((o: any) => (o.top || 0) + (o.height || 0))) + 40
          : 200;

        const generatedObjects = gatewayRes.outputJson && !Array.isArray(gatewayRes.outputJson) && Array.isArray(gatewayRes.outputJson.objects)
          ? gatewayRes.outputJson.objects
          : [
              {
                type: "rect",
                originX: "left",
                originY: "top",
                left: 60,
                top: newSectionY,
                width: 800,
                height: 180,
                fill: "#f8fafc",
                rx: 12,
                ry: 12,
              },
              {
                type: "textbox",
                originX: "left",
                originY: "top",
                left: 90,
                top: newSectionY + 30,
                width: 740,
                text: `AI Synthesized Section: ${prompt.toUpperCase()}`,
                fontSize: 24,
                fontWeight: "bold",
                fontFamily: "Arial",
                fill: "#2563eb",
              },
              {
                type: "textbox",
                originX: "left",
                originY: "top",
                left: 90,
                top: newSectionY + 80,
                width: 700,
                text: gatewayRes.outputText || "Generated dynamically to expand your layout with targeted conversion copy and structured visual hierarchy.",
                fontSize: 16,
                fontFamily: "Arial",
                fill: "#64748b",
              },
            ];

        parsed.objects.push(...generatedObjects);
        const updatedJson = JSON.stringify(parsed);

        return c.json({ 
          data: { 
            updatedJson, 
            sectionObjects: generatedObjects, 
            creditsRemaining: costResult.remainingBalance,
            aiMetadata: {
              provider: gatewayRes.providerSlug,
              model: gatewayRes.modelIdentifier,
              tokens: gatewayRes.totalTokens,
              isFallback: gatewayRes.isFallback ?? false,
            }
          } 
        }, 200);
      } catch (error: any) {
        const status = error.name === "InsufficientCreditsError" ? 402 : 500;
        return c.json({ error: error?.message || "Failed to regenerate section" }, status);
      }
    },
  )
  // ==========================================
  // ENTERPRISE AI GATEWAY & WORKFLOW ENDPOINTS
  // ==========================================
  .post(
    "/execute",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        taskCode: z.string(),
        prompt: z.string().optional(),
        messages: z.array(z.object({
          role: z.enum(["system", "user", "assistant"]),
          content: z.string(),
        })).optional(),
        workspaceId: z.string().optional(),
        projectId: z.string().optional(),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser");
      const userId = authUser?.id;
      const { taskCode, prompt, messages, workspaceId, projectId } = c.req.valid("json");

      try {
        const systemMemory = await ProjectMemoryEngine.buildSystemContextPrompt(workspaceId || null, prompt);
        const routePlan = await ModelRoutingEngine.resolveRoute(taskCode);

        const fullMessages = [
          { role: "system" as const, content: systemMemory },
          ...(messages || [{ role: "user" as const, content: prompt || "" }]),
        ];

        const primaryReq = { ...routePlan.primaryRequest, messages: fullMessages, prompt };
        const fallbackReq = routePlan.fallbackRequest ? { ...routePlan.fallbackRequest, messages: fullMessages, prompt } : undefined;

        const res = await AIGatewayService.execute(primaryReq, fallbackReq);

        if (!res.success) {
          return c.json({ error: res.error || "AI Gateway execution failed" }, 500);
        }

        if (userId) {
          await CostAuditingEngine.recordUsageAndDeductCredits({
            userId,
            workspaceId,
            projectId,
            providerSlug: res.providerSlug,
            modelIdentifier: res.modelIdentifier,
            promptTokens: res.promptTokens,
            completionTokens: res.completionTokens,
            totalTokens: res.totalTokens,
            creditCost: 0,
            transactionDescription: `Gateway execution (${taskCode})`,
          }).catch((e) => console.error("Audit error:", e));
        }

        return c.json({ data: res });
      } catch (err: any) {
        return c.json({ error: err?.message || "Internal Gateway error" }, 500);
      }
    }
  )
  .post(
    "/jobs",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        taskCode: z.string(),
        payload: z.record(z.string(), z.any()),
        workspaceId: z.string().optional(),
        projectId: z.string().optional(),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser");
      const { taskCode, payload, workspaceId, projectId } = c.req.valid("json");

      try {
        const job = await AIJobQueueEngine.enqueueJob({
          userId: authUser?.id,
          workspaceId: workspaceId || null,
          projectId: projectId || null,
          taskCode,
          payload,
        });

        return c.json({ data: { jobId: job.id, status: job.status } }, 202);
      } catch (err: any) {
        return c.json({ error: err?.message || "Failed to enqueue AI job" }, 500);
      }
    }
  )
  .get(
    "/jobs/:jobId",
    requireAuth(),
    async (c) => {
      const jobId = c.req.param("jobId") || "";
      const job = await AIJobQueueEngine.getJobStatus(jobId);

      if (!job) {
        return c.json({ error: "Job not found" }, 404);
      }

      return c.json({
        data: {
          id: job.id,
          status: job.status,
          result: job.resultJson ? JSON.parse(job.resultJson) : null,
          errorMessage: job.errorMessage,
          attempts: job.attempts,
          createdAt: job.createdAt,
          completedAt: job.completedAt,
        },
      });
    }
  )
  .get(
    "/health",
    async (c) => {
      const healthResults = await AIGatewayService.checkAllProvidersHealth();
      return c.json({ data: healthResults });
    }
  )
  .get(
    "/memory",
    requireAuth(),
    async (c) => {
      const workspaceId = c.req.query("workspaceId");
      const memory = await ProjectMemoryEngine.getWorkspaceMemory(workspaceId);
      return c.json({ data: memory });
    }
  )
  .post(
    "/compile",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        dsl: z.string(),
        projectId: z.string().optional(),
      })
    ),
    async (c) => {
      const auth = c.get("authUser");
      const userId = auth?.id || "anonymous";
      const workspaceId = (auth as any)?.workspaceId || "default";
      const { dsl, projectId } = c.req.valid("json");

      try {
        const { getServerKernel } = await import("@/core/runtime/server");
        const kernel = await getServerKernel();
        const compiler = kernel.container.resolve<any>("Compiler");

        const context = {
          userId,
          workspaceId,
          projectId: projectId || "mock-project",
          permissions: new Set<string>(),
          locale: "en-US",
          featureFlags: new Map<string, boolean>(),
          activeExperiments: new Map<string, string>(),
        };

        const result = await compiler.compile(dsl, context);
        return c.json({ data: result });
      } catch (err: any) {
        return c.json({ error: err.message || "Compilation failed" }, 500);
      }
    }
  )
  /**
   * POST /api/ai/variations
   * Synthesizes multi-concept design variations from input DesignJSON document.
   */
  .post(
    "/variations",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        design: z.any(),
        count: z.number().optional(),
      })
    ),
    async (c) => {
      const { design, count } = c.req.valid("json");
      try {
        const { GenerationEngine } = await import("@/core/ai/generation-engine");
        const variations = GenerationEngine.synthesizeVariations(design, count || 3);
        return c.json({ data: variations });
      } catch (err: any) {
        return c.json({ error: err?.message || "Variation generation failed" }, 500);
      }
    }
  );

export default app;
