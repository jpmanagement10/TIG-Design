import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { requireAuth } from "@/lib/middleware/auth-middleware";
import { ExportEngineService, ExportFormat } from "@/lib/export-engine";
import { CodeGenerationAgent } from "@/features/ai/agents/code-gen-agent";

const app = new Hono()
  /**
   * POST /api/export/project
   * Run structural export using the pluggable ExportEngineService
   */
  .post(
    "/project",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        projectId: z.string().min(1),
        format: z.enum([
          "png",
          "svg",
          "jpg",
          "json",
          "figma-json",
          "html-tailwind",
          "html-vanilla",
          "react",
          "nextjs",
          "swiftui",
        ]),
        canvasJson: z.record(z.string(), z.any()),
        options: z
          .object({
            quality: z.number().optional(),
            includeTailwind: z.boolean().optional(),
            componentName: z.string().optional(),
            minify: z.boolean().optional(),
            wcagAA: z.boolean().optional(),
            pageTitle: z.string().optional(),
            seoDescription: z.string().optional(),
          })
          .optional(),
        workspaceId: z.string().optional(),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser");
      if (!authUser?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const { projectId, format, canvasJson, options, workspaceId } = c.req.valid("json");

      try {
        const result = await ExportEngineService.exportProject({
          projectId,
          format: format as ExportFormat,
          canvasJson,
          options,
          workspaceId: workspaceId || null,
          userId: authUser.id,
        });

        return c.json({ data: result }, 200);
      } catch (error: any) {
        console.error("Export Error:", error);
        return c.json({ error: error?.message || "Export processing failed" }, 500);
      }
    }
  )
  /**
   * POST /api/export/code-gen
   * Run the Code Generation Agent to synthesize WCAG 2.2 AA production code
   */
  .post(
    "/code-gen",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        projectId: z.string().min(1),
        targetFramework: z.enum(["react", "nextjs", "html-tailwind", "swiftui"]),
        canvasJson: z.record(z.string(), z.any()),
        customInstructions: z.string().optional(),
        enforceWcagAA: z.boolean().optional(),
        workspaceId: z.string().optional(),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser");
      if (!authUser?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const { projectId, targetFramework, canvasJson, customInstructions, enforceWcagAA, workspaceId } = c.req.valid("json");

      try {
        const result = await CodeGenerationAgent.generateCode({
          userId: authUser.id,
          workspaceId: workspaceId || null,
          projectId,
          targetFramework,
          canvasJson,
          customInstructions,
          enforceWcagAA,
        });

        return c.json({ data: result }, 200);
      } catch (error: any) {
        const status = error?.name === "InsufficientCreditsError" ? 402 : 500;
        return c.json({ error: error?.message || "Code generation failed" }, status);
      }
    }
  );

export default app;
