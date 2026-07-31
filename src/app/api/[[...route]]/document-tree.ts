import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { requireAuth } from "@/lib/middleware/auth-middleware";
import { SemanticTreeService } from "@/features/editor/tree-service";
import { TokenEngine } from "@/features/design-system/token-engine";
import { SemanticRenderer } from "@/features/editor/utils/semantic-renderer";

const app = new Hono()
  /**
   * GET /api/document-tree/projects/:projectId/pages
   */
  .get(
    "/projects/:projectId/pages",
    requireAuth(),
    async (c) => {
      const projectId = c.req.param("projectId") || "";
      const pages = await SemanticTreeService.getProjectPages(projectId);
      return c.json({ data: pages });
    }
  )
  /**
   * POST /api/document-tree/projects/:projectId/pages
   */
  .post(
    "/projects/:projectId/pages",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        name: z.string().min(1),
        slug: z.string().min(1),
        canvasWidth: z.number().int().optional(),
        canvasHeight: z.number().int().optional(),
        sortOrder: z.number().int().optional(),
      })
    ),
    async (c) => {
      const projectId = c.req.param("projectId") || "";
      const payload = c.req.valid("json");

      const page = await SemanticTreeService.createPage({
        projectId,
        ...payload,
      });

      return c.json({ data: page }, 201);
    }
  )
  /**
   * DELETE /api/document-tree/pages/:pageId
   */
  .delete(
    "/pages/:pageId",
    requireAuth(),
    zValidator("query", z.object({ projectId: z.string().min(1) })),
    async (c) => {
      const pageId = c.req.param("pageId") || "";
      const { projectId } = c.req.valid("query");
      const success = await SemanticTreeService.deletePage(projectId, pageId);
      return c.json({ success, id: pageId });
    }
  )
  /**
   * GET /api/document-tree/pages/:pageId/tree
   */
  .get(
    "/pages/:pageId/tree",
    requireAuth(),
    async (c) => {
      const pageId = c.req.param("pageId") || "";
      const tree = await SemanticTreeService.getPageTree(pageId, true);
      return c.json({ data: tree });
    }
  )
  /**
   * POST /api/document-tree/pages/:pageId/nodes
   */
  .post(
    "/pages/:pageId/nodes",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        projectId: z.string().min(1),
        parentNodeId: z.string().nullable().optional(),
        componentDefinitionId: z.string().nullable().optional(),
        nodeType: z.string().min(1),
        nodeName: z.string().min(1),
        semanticPropsJson: z.any(),
        sortOrder: z.number().int().optional().default(0),
      })
    ),
    async (c) => {
      const pageId = c.req.param("pageId") || "";
      const payload = c.req.valid("json");

      const node = await SemanticTreeService.addNode({
        projectId: payload.projectId,
        pageId,
        parentNodeId: payload.parentNodeId ?? null,
        componentDefinitionId: payload.componentDefinitionId ?? null,
        nodeType: payload.nodeType,
        nodeName: payload.nodeName,
        semanticPropsJson: payload.semanticPropsJson ?? {},
        sortOrder: payload.sortOrder,
      });

      return c.json({ data: node }, 201);
    }
  )
  /**
   * PATCH /api/document-tree/nodes/:nodeId
   */
  .patch(
    "/nodes/:nodeId",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        nodeName: z.string().optional(),
        semanticPropsJson: z.any().optional(),
        sortOrder: z.number().int().optional(),
        parentNodeId: z.string().nullable().optional(),
      })
    ),
    async (c) => {
      const nodeId = c.req.param("nodeId") || "";
      const payload = c.req.valid("json");

      const updated = await SemanticTreeService.updateNode(nodeId, payload);
      if (!updated) {
        return c.json({ error: "Node not found" }, 404);
      }

      return c.json({ data: updated });
    }
  )
  /**
   * DELETE /api/document-tree/nodes/:nodeId
   */
  .delete(
    "/nodes/:nodeId",
    requireAuth(),
    async (c) => {
      const nodeId = c.req.param("nodeId") || "";
      const success = await SemanticTreeService.deleteNode(nodeId);
      return c.json({ success, id: nodeId });
    }
  )
  /**
   * POST /api/document-tree/pages/:pageId/sync
   */
  .post(
    "/pages/:pageId/sync",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        projectId: z.string().min(1),
        nodes: z.array(
          z.object({
            id: z.string().optional(),
            parentNodeId: z.string().nullable().optional(),
            componentDefinitionId: z.string().nullable().optional(),
            nodeType: z.string().min(1),
            nodeName: z.string().min(1),
            semanticPropsJson: z.any(),
            sortOrder: z.number().int(),
          })
        ),
      })
    ),
    async (c) => {
      const pageId = c.req.param("pageId") || "";
      const { projectId, nodes } = c.req.valid("json");

      const formattedNodes = nodes.map((n) => ({
        id: n.id,
        parentNodeId: n.parentNodeId ?? null,
        componentDefinitionId: n.componentDefinitionId ?? null,
        nodeType: n.nodeType,
        nodeName: n.nodeName,
        semanticPropsJson: n.semanticPropsJson ?? {},
        sortOrder: n.sortOrder,
      }));

      const synced = await SemanticTreeService.syncPageTree(projectId, pageId, formattedNodes);
      return c.json({ data: synced });
    }
  )
  /**
   * GET /api/document-tree/pages/:pageId/render-fabric
   * Renders the semantic document tree for a page into Fabric.js JSON format.
   */
  .get(
    "/pages/:pageId/render-fabric",
    requireAuth(),
    async (c) => {
      const pageId = c.req.param("pageId") || "";
      const workspaceId = c.req.query("workspaceId");

      const tree = await SemanticTreeService.getPageTree(pageId, false);
      const tokens = await TokenEngine.resolveWorkspaceTokens(workspaceId);

      const fabricJson = SemanticRenderer.renderTreeToFabricJSON(tree, tokens);
      return c.json({ data: fabricJson });
    }
  );

export default app;
