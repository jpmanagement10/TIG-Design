import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { eq } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { designBriefs, projects, aiGenerations } from "@/db/schema";
import { requireAuth } from "@/lib/middleware/auth-middleware";
import { MultiAgentOrchestrator } from "@/features/ai/orchestrator";

const DEFAULT_CANVAS_JSON = JSON.stringify({
  version: "5.3.0",
  objects: [],
  background: "#ffffff",
});

const app = new Hono()
  /**
   * POST /api/wizard/briefs
   * Saves the wizard context as a DesignBrief + creates a blank project + queues AI generation concepts.
   * Returns { briefId, projectId, generationId } for redirect to /concepts/[generationId]
   */
  .post(
    "/briefs",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        categoryId: z.string().min(1),
        brandName: z.string().min(1).default("Untitled Design"),
        valueProp: z.string().default(""),
        styleVibe: z.string().default("Clean Minimalist"),
        targetAudience: z.string().optional(),
        ctaText: z.string().optional(),
        rawAnswers: z.record(z.string(), z.any()),
      })
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const {
        categoryId,
        brandName,
        valueProp,
        styleVibe,
        targetAudience,
        ctaText,
        rawAnswers,
      } = c.req.valid("json");

      // 1. Create a blank project for this brief
      const [project] = await db
        .insert(projects)
        .values({
          name: brandName || "Untitled Design",
          json: DEFAULT_CANVAS_JSON,
          width: 1440,
          height: 900,
          userId: auth.id,
          categoryId,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      if (!project) {
        return c.json({ error: "Failed to create project" }, 500);
      }

      // 2. Create the DesignBrief linked to the new project
      const [brief] = await db
        .insert(designBriefs)
        .values({
          userId: auth.id,
          projectId: project.id,
          categoryId,
          brandName,
          valueProp: valueProp || `A professional ${categoryId} design`,
          styleVibe,
          targetAudience: targetAudience || null,
          ctaText: ctaText || null,
          rawAnswersJson: JSON.stringify(rawAnswers),
          status: "PENDING",
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      if (!brief) {
        return c.json({ error: "Failed to create design brief" }, 500);
      }

      // 3. Create the AI Generation record upfront so generationId is known immediately
      const [generation] = await db
        .insert(aiGenerations)
        .values({
          userId: auth.id,
          workspaceId: null,
          categoryId,
          wizardAnswers: JSON.stringify(rawAnswers),
          creditsConsumed: 3,
          status: "PENDING",
          createdAt: new Date(),
        })
        .returning();

      // 4. Trigger concept synthesis asynchronously in background
      (async () => {
        try {
          const prompt = `Generate responsive design layout concepts for brand: ${brandName}. Core Value Prop: ${valueProp}. Target Audience: ${targetAudience || "General"}. Style Vibe: ${styleVibe}.`;
          await MultiAgentOrchestrator.executePipeline({
            userId: auth.id,
            workspaceId: null,
            projectId: project.id,
            categoryId,
            userPrompt: prompt,
            wizardAnswersJson: rawAnswers,
            generationId: generation.id,
          });
        } catch (err: any) {
          console.error("Async concept pipeline trigger error:", err);
          await db
            .update(aiGenerations)
            .set({
              status: "FAILED",
              errorMessage: err?.message || "Concept synthesis failed",
            })
            .where(eq(aiGenerations.id, generation.id))
            .catch((e) => console.error("Failed to set generation FAILED status:", e));
        }
      })();

      return c.json({
        data: {
          briefId: brief.id,
          projectId: project.id,
          generationId: generation.id,
        },
      }, 201);
    }
  )
  /**
   * GET /api/wizard/briefs/:briefId
   * Fetches a DesignBrief by ID (used by Editor to load the wizard context).
   */
  .get(
    "/briefs/:briefId",
    requireAuth(),
    zValidator("param", z.object({ briefId: z.string() })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const { briefId } = c.req.valid("param");

      const [brief] = await db
        .select()
        .from(designBriefs)
        .where(eq(designBriefs.id, briefId));

      if (!brief || brief.userId !== auth.id) {
        return c.json({ error: "Brief not found" }, 404);
      }

      const rawAnswers = (() => {
        try {
          return JSON.parse(brief.rawAnswersJson);
        } catch {
          return {};
        }
      })();

      return c.json({
        data: {
          id: brief.id,
          userId: brief.userId,
          projectId: brief.projectId,
          categoryId: brief.categoryId,
          brandName: brief.brandName,
          valueProp: brief.valueProp,
          styleVibe: brief.styleVibe,
          targetAudience: brief.targetAudience,
          ctaText: brief.ctaText,
          rawAnswers,
          status: brief.status,
          createdAt: brief.createdAt,
          updatedAt: brief.updatedAt,
        },
      });
    }
  )
  /**
   * PATCH /api/wizard/briefs/:briefId/status
   * Updates the brief status (GENERATING, COMPLETED, FAILED)
   */
  .patch(
    "/briefs/:briefId/status",
    requireAuth(),
    zValidator("param", z.object({ briefId: z.string() })),
    zValidator("json", z.object({
      status: z.enum(["PENDING", "GENERATING", "COMPLETED", "FAILED"]),
    })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth?.id) return c.json({ error: "Unauthorized" }, 401);

      const { briefId } = c.req.valid("param");
      const { status } = c.req.valid("json");

      const [updated] = await db
        .update(designBriefs)
        .set({ status, updatedAt: new Date() })
        .where(eq(designBriefs.id, briefId))
        .returning();

      return c.json({ data: updated });
    }
  );

export default app;
