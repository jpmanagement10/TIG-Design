import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";

import { ProjectPlanningEngine } from "@/features/planning/planning-engine";
import { AIInterviewerEngine } from "@/features/planning/interviewer";
import { requireAuth } from "@/lib/middleware/auth-middleware";

const app = new Hono()
  /**
   * POST /api/planning/synthesize
   * Synthesizes a structured Project Blueprint from wizard answers.
   */
  .post(
    "/synthesize",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        categoryId: z.string().optional(),
        categoryName: z.string(),
        categorySlug: z.string(),
        domain: z.string().optional(),
        defaultWidth: z.number().int().optional(),
        defaultHeight: z.number().int().optional(),
        wizardAnswers: z.record(z.string(), z.any()),
        workspaceId: z.string().optional().nullable(),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser" as any);
      const payload = c.req.valid("json");

      try {
        const blueprint = await ProjectPlanningEngine.synthesizeBlueprint({
          ...payload,
          userId: authUser?.id || authUser?.token?.sub || "anonymous",
        });

        return c.json({ data: blueprint });
      } catch (err: any) {
        console.error("Planning synthesize error:", err);
        return c.json({ error: err?.message || "Failed to synthesize project blueprint" }, 500);
      }
    }
  )
  /**
   * POST /api/planning/analyze
   * Evaluates user requirements and returns clarifying questions if ambiguous.
   */
  .post(
    "/analyze",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        prompt: z.string().optional(),
        categoryName: z.string().optional(),
        currentAnswers: z.record(z.string(), z.any()).optional(),
        workspaceId: z.string().optional().nullable(),
      })
    ),
    async (c) => {
      const payload = c.req.valid("json");

      try {
        const analysis = await AIInterviewerEngine.analyzeRequirements(payload);
        return c.json({ data: analysis });
      } catch (err: any) {
        console.error("Interviewer analyze error:", err);
        return c.json({ error: err?.message || "Failed to analyze requirements" }, 500);
      }
    }
  )
  /**
   * POST /api/planning/refine
   * Merges user clarification answers into existing requirements.
   */
  .post(
    "/refine",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        currentAnswers: z.record(z.string(), z.any()),
        userClarifications: z.record(z.string(), z.any()),
      })
    ),
    async (c) => {
      const { currentAnswers, userClarifications } = c.req.valid("json");
      const refined = AIInterviewerEngine.refineAnswers(currentAnswers, userClarifications);
      return c.json({ data: refined });
    }
  );

export default app;
