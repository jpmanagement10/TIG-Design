import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { requireAuth } from "@/lib/middleware/auth-middleware";
import { TokenEngine } from "@/features/design-system/token-engine";
import { ConstraintChecker } from "@/features/design-system/constraint-checker";
import { ComponentLibraryEngine } from "@/features/design-system/component-library";

const app = new Hono()
  /**
   * GET /api/design-system/tokens
   * Fetches resolved design tokens (colors, typography, spacing, radius, shadows) for a workspace.
   */
  .get(
    "/tokens",
    requireAuth(),
    async (c) => {
      const workspaceId = c.req.query("workspaceId");
      const tokens = await TokenEngine.resolveWorkspaceTokens(workspaceId);
      return c.json({ data: tokens });
    }
  )
  /**
   * POST /api/design-system/tokens
   */
  .post(
    "/tokens",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        workspaceId: z.string().min(1),
        tokenGroup: z.string().min(1),
        tokenKey: z.string().min(1),
        tokenValue: z.string().min(1),
        description: z.string().optional(),
      })
    ),
    async (c) => {
      const payload = c.req.valid("json");
      const token = await TokenEngine.upsertToken(payload);
      return c.json({ data: token }, 201);
    }
  )
  /**
   * DELETE /api/design-system/tokens/:tokenId
   */
  .delete(
    "/tokens/:tokenId",
    requireAuth(),
    zValidator("query", z.object({ workspaceId: z.string().min(1) })),
    async (c) => {
      const tokenId = c.req.param("tokenId") || "";
      const { workspaceId } = c.req.valid("query");
      const deleted = await TokenEngine.deleteToken(workspaceId, tokenId);
      return c.json({ success: !!deleted, id: tokenId });
    }
  )
  /**
   * POST /api/design-system/validate-constraints
   * Validates semantic tree nodes against WCAG 2.2 AA contrast rules and font limits.
   */
  .post(
    "/validate-constraints",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        workspaceId: z.string().optional(),
        nodes: z.array(z.any()),
      })
    ),
    async (c) => {
      const { workspaceId, nodes } = c.req.valid("json");
      const tokens = await TokenEngine.resolveWorkspaceTokens(workspaceId);
      const violations = await ConstraintChecker.validateSemanticTree(nodes, tokens, workspaceId);
      return c.json({ data: violations });
    }
  )
  /**
   * GET /api/design-system/components
   * Fetches component definitions from `componentDefinitions` table (`HERO`, `NAVBAR`, `PRICING`, etc.).
   */
  .get(
    "/components",
    requireAuth(),
    async (c) => {
      const category = c.req.query("category");
      const definitions = await ComponentLibraryEngine.getDefinitions(category);
      return c.json({ data: definitions });
    }
  )
  /**
   * GET /api/design-system/components/:id
   */
  .get(
    "/components/:id",
    requireAuth(),
    async (c) => {
      const id = c.req.param("id") || "";
      const definition = await ComponentLibraryEngine.getDefinitionById(id);
      if (!definition) {
        return c.json({ error: "Component definition not found" }, 404);
      }
      return c.json({ data: definition });
    }
  )
  /**
   * POST /api/design-system/components/seed
   * Admin/Owner helper endpoint to seed default enterprise component definitions.
   */
  .post(
    "/components/seed",
    requireAuth(),
    async (c) => {
      await ComponentLibraryEngine.seedDefaultComponents();
      return c.json({ success: true, message: "Default component definitions seeded successfully." });
    }
  )
  /**
   * POST /api/design-system/swap-theme
   * Dynamic theme token override route handler.
   */
  .post(
    "/swap-theme",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        design: z.any(),
        themeId: z.string(),
      })
    ),
    async (c) => {
      const { design, themeId } = c.req.valid("json");
      try {
        const { DesignSystemsRuntime } = await import("@/core/design-system/dsr");
        const updatedDesign = DesignSystemsRuntime.applyThemeOverrides(design, themeId);
        return c.json({ data: updatedDesign });
      } catch (err: any) {
        return c.json({ error: err?.message || "Theme swap failed" }, 500);
      }
    }
  );

export default app;
