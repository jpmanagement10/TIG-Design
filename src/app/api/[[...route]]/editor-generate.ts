import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { eq } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { designBriefs, projects, aiJobQueue, aiTaskTypes } from "@/db/schema";
import { requireAuth } from "@/lib/middleware/auth-middleware";
import { MultiAgentOrchestrator } from "@/features/ai/orchestrator";

const app = new Hono()
  /**
   * POST /api/editor/generate
   * Triggers a background AI generation job for the editor canvas from a DesignBrief.
   * Body: { projectId, briefId, userPrompt?, regenerateSection? }
   * Returns: { jobId }
   *
   * On completion, the orchestrator writes the semantic tree directly to the canvas
   * via SemanticTreeService.syncPageTree().
   */
  .post(
    "/generate",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        projectId: z.string().min(1),
        briefId: z.string().min(1),
        userPrompt: z.string().optional(),
        regenerateSection: z.string().optional(),
      })
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const { projectId, briefId, userPrompt, regenerateSection } = c.req.valid("json");

      // Fetch and validate brief ownership
      const [brief] = await db
        .select()
        .from(designBriefs)
        .where(eq(designBriefs.id, briefId));

      if (!brief) {
        return c.json({ error: "Design brief not found" }, 404);
      }

      // Verify project ownership
      const [project] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, projectId));

      if (!project) {
        return c.json({ error: "Project not found" }, 404);
      }

      // Parse raw answers for context
      const rawAnswers = (() => {
        try { return JSON.parse(brief.rawAnswersJson); } catch { return {}; }
      })();

      // Build the rich user prompt from brief context
      const composedPrompt = userPrompt || `
Create a professional ${brief.styleVibe} design for "${brief.brandName}".
Value Proposition: ${brief.valueProp}
${brief.targetAudience ? `Target Audience: ${brief.targetAudience}` : ""}
${brief.ctaText ? `Call to Action: ${brief.ctaText}` : ""}
${regenerateSection ? `Focus on regenerating the ${regenerateSection} section only.` : "Generate a complete landing page design."}
      `.trim();

      // Look up or resolve a task type ID for editor generation
      let [taskType] = await db
        .select()
        .from(aiTaskTypes)
        .where(eq(aiTaskTypes.taskCode, regenerateSection ? "REGEN_SECTION" : "EDITOR_GENERATE"));

      if (!taskType) {
        [taskType] = await db
          .insert(aiTaskTypes)
          .values({
            taskCode: regenerateSection ? "REGEN_SECTION" : "EDITOR_GENERATE",
            description: regenerateSection ? "Regenerate a single editor section" : "Full editor AI generation from brief",
          })
          .returning();
      }

      // Create background job record
      const [job] = await db
        .insert(aiJobQueue)
        .values({
          userId: auth.id,
          projectId,
          taskTypeId: taskType.id,
          payloadJson: JSON.stringify({ projectId, briefId, rawAnswers, regenerateSection }),
          progressJson: JSON.stringify({ percent: 0, stage: "QUEUED", message: "Initializing AI generation engine..." }),
          status: "PENDING",
          createdAt: new Date(),
        })
        .returning();

      if (!job) {
        return c.json({ error: "Failed to queue generation job" }, 500);
      }

      // Update brief status to GENERATING
      await db
        .update(designBriefs)
        .set({ status: "GENERATING", updatedAt: new Date() })
        .where(eq(designBriefs.id, briefId));

      // Fire-and-forget: run the orchestrator in the background
      (async () => {
        try {
          const result = await MultiAgentOrchestrator.executePipeline({
            userId: auth.id,
            projectId,
            categoryId: brief.categoryId,
            userPrompt: composedPrompt,
            wizardAnswersJson: rawAnswers,
            jobId: job.id,
          });

          // Save primary layout version JSON into project record for canvas rendering
          if (result.versions?.[0]?.json && projectId) {
            await db
              .update(projects)
              .set({
                json: result.versions[0].json,
                updatedAt: new Date(),
              })
              .where(eq(projects.id, projectId));
          }

          // Mark brief as completed
          await db
            .update(designBriefs)
            .set({ status: "COMPLETED", updatedAt: new Date() })
            .where(eq(designBriefs.id, briefId));
        } catch (err: any) {
          console.error("[editor-generate] Pipeline failed:", err);
          await db
            .update(aiJobQueue)
            .set({
              status: "FAILED",
              errorMessage: err?.message || "Generation failed",
            })
            .where(eq(aiJobQueue.id, job.id));

          await db
            .update(designBriefs)
            .set({ status: "FAILED", updatedAt: new Date() })
            .where(eq(designBriefs.id, briefId));
        }
      })();

      return c.json({ data: { jobId: job.id } }, 202);
    }
  )
  /**
   * GET /api/editor/generate/jobs/:jobId
   * Polls a generation job for status & progress.
   */
  .get(
    "/generate/jobs/:jobId",
    requireAuth(),
    zValidator("param", z.object({ jobId: z.string() })),
    async (c) => {
      try {
        const auth = c.get("authUser");
        if (!auth?.id) return c.json({ error: "Unauthorized" }, 401);

        const { jobId } = c.req.valid("param");

        const [job] = await db
          .select()
          .from(aiJobQueue)
          .where(eq(aiJobQueue.id, jobId));

        if (!job) {
          return c.json({ error: "Job not found" }, 404);
        }

        const progress = (() => {
          try {
            return typeof job.progressJson === "string"
              ? JSON.parse(job.progressJson)
              : job.progressJson;
          } catch {
            return { percent: 0, stage: "UNKNOWN" };
          }
        })();

        return c.json({
          data: {
            jobId: job.id,
            status: job.status,
            percent: progress?.percent || 0,
            stage: progress?.stage || "",
            message: progress?.message || "",
            errorMessage: job.errorMessage,
          },
        });
      } catch (err: any) {
        console.error("Job poll error:", err);
        return c.json({ error: err?.message || "Failed to fetch job status" }, 500);
      }
    }
  );

export default app;
