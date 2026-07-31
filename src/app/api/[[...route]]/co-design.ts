import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { requireAuth } from "@/lib/middleware/auth-middleware";
import { CoDesignEngine } from "@/features/ai/co-design";
import { DiffSuggestionEngine } from "@/features/ai/diff-engine";

const app = new Hono()
  /**
   * POST /api/co-design/chat
   * Handles conversational co-design directly inside the canvas editor.
   */
  .post(
    "/chat",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        projectId: z.string().min(1),
        pageId: z.string().min(1),
        selectedNodeId: z.string().nullable().optional(),
        userMessage: z.string().min(1),
        workspaceId: z.string().optional(),
        conversationHistory: z
          .array(
            z.object({
              role: z.enum(["user", "assistant"]),
              content: z.string(),
            })
          )
          .optional(),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser");
      if (!authUser?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const payload = c.req.valid("json");

      try {
        const result = await CoDesignEngine.executeChat({
          userId: authUser.id,
          workspaceId: payload.workspaceId || null,
          projectId: payload.projectId,
          pageId: payload.pageId,
          selectedNodeId: payload.selectedNodeId || null,
          userMessage: payload.userMessage,
          conversationHistory: payload.conversationHistory || [],
        });

        return c.json({ data: result }, 200);
      } catch (error: any) {
        const status = error?.name === "InsufficientCreditsError" ? 402 : 500;
        return c.json({ error: error?.message || "Co-design chat failed" }, status);
      }
    }
  )
  /**
   * POST /api/co-design/diff
   * Calculates granular semantic tree diffs between before and after node states.
   */
  .post(
    "/diff",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        beforeNodes: z.array(z.any()),
        afterNodes: z.array(z.any()),
      })
    ),
    async (c) => {
      const { beforeNodes, afterNodes } = c.req.valid("json");
      const diffs = DiffSuggestionEngine.computeSemanticDiff(beforeNodes, afterNodes);
      return c.json({ data: diffs }, 200);
    }
  )
  /**
   * POST /api/co-design/apply-suggestion
   * Applies an AI co-design suggestion to the document tree and records learning feedback.
   */
  .post(
    "/apply-suggestion",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        projectId: z.string().min(1),
        pageId: z.string().min(1),
        generationId: z.string().nullable().optional(),
        suggestion: z.object({
          actionType: z.enum(["UPDATE_NODE", "ADD_NODE", "DELETE_NODE", "REPLACE_TREE", "NO_ACTION"]),
          targetNodeId: z.string().nullable(),
          parentNodeId: z.string().nullable().optional(),
          proposedNodeData: z.any().optional(),
          explanation: z.string(),
        }),
        promptUsed: z.string(),
        acceptanceStatus: z.enum(["ACCEPTED", "REJECTED", "MODIFIED"]),
        userRating: z.number().int().min(1).max(5).optional().default(5),
      })
    ),
    async (c) => {
      const payload = c.req.valid("json");

      try {
        const result = await DiffSuggestionEngine.applySuggestion({
          projectId: payload.projectId,
          pageId: payload.pageId,
          generationId: payload.generationId || null,
          suggestion: payload.suggestion,
          promptUsed: payload.promptUsed,
          acceptanceStatus: payload.acceptanceStatus,
          userRating: payload.userRating,
        });

        return c.json({ data: result }, 200);
      } catch (error: any) {
        return c.json({ error: error?.message || "Failed to apply suggestion" }, 500);
      }
    }
  );

export default app;
