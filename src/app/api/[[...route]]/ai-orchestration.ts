import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { requireAuth } from "@/lib/middleware/auth-middleware";
import { MultiAgentOrchestrator, SubAgentRole } from "@/features/ai/orchestrator";

const app = new Hono()
  /**
   * POST /api/ai-orchestration/synthesize
   * Runs the complete 5-stage Multi-Agent Co-Design Pipeline (Business Analyst -> Brand Strategist -> UX Planner -> Copywriter -> UI Designer).
   */
  .post(
    "/synthesize",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        userPrompt: z.string().min(1),
        workspaceId: z.string().optional(),
        projectId: z.string().optional(),
        categoryId: z.string().optional(),
        wizardAnswersJson: z.record(z.string(), z.any()).optional(),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser");
      if (!authUser?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const payload = c.req.valid("json");

      try {
        const result = await MultiAgentOrchestrator.executePipeline({
          userId: authUser.id,
          workspaceId: payload.workspaceId || null,
          projectId: payload.projectId || null,
          categoryId: payload.categoryId || null,
          userPrompt: payload.userPrompt,
          wizardAnswersJson: payload.wizardAnswersJson || {},
        });

        return c.json({ data: result }, 201);
      } catch (error: any) {
        const status = error?.name === "InsufficientCreditsError" ? 402 : 500;
        return c.json({ error: error?.message || "Multi-Agent synthesis failed" }, status);
      }
    }
  )
  /**
   * POST /api/ai-orchestration/subagent
   * Runs an individual specialized sub-agent (BUSINESS_ANALYST, BRAND_STRATEGIST, UX_PLANNER, COPYWRITER, UI_DESIGNER) standalone.
   */
  .post(
    "/subagent",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        agentRole: z.enum(["BUSINESS_ANALYST", "BRAND_STRATEGIST", "UX_PLANNER", "COPYWRITER", "UI_DESIGNER", "CODE_GENERATOR"]),
        inputContext: z.record(z.string(), z.any()),
        workspaceId: z.string().optional(),
        projectId: z.string().optional(),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser");
      if (!authUser?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const { agentRole, inputContext, workspaceId, projectId } = c.req.valid("json");

      try {
        const stepResult = await MultiAgentOrchestrator.runSubAgentStep({
          userId: authUser.id,
          workspaceId: workspaceId || null,
          projectId: projectId || null,
          agentRole: agentRole as SubAgentRole,
          inputContext,
        });

        return c.json({ data: stepResult }, 200);
      } catch (error: any) {
        const status = error?.name === "InsufficientCreditsError" ? 402 : 500;
        return c.json({ error: error?.message || "Sub-agent execution failed" }, status);
      }
    }
  );

export default app;
