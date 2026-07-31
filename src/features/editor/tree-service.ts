import { eq, asc, and } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { projectPages, componentTreeNodes } from "@/db/schema";

export interface SemanticNodeDTO {
  id: string;
  projectId: string;
  pageId: string;
  parentNodeId: string | null;
  componentDefinitionId: string | null;
  nodeType: string; // SECTION, CONTAINER, TEXT, IMAGE, BUTTON
  nodeName: string;
  semanticPropsJson: Record<string, any>;
  sortOrder: number;
  children?: SemanticNodeDTO[];
}

export interface ProjectPageDTO {
  id: string;
  projectId: string;
  name: string;
  slug: string;
  sortOrder: number;
  canvasWidth: number;
  canvasHeight: number;
  nodes?: SemanticNodeDTO[];
}

export class SemanticTreeService {
  /**
   * Retrieves all pages for a project ordered by `sortOrder`.
   */
  static async getProjectPages(projectId: string): Promise<ProjectPageDTO[]> {
    const pages = await db
      .select()
      .from(projectPages)
      .where(eq(projectPages.projectId, projectId))
      .orderBy(asc(projectPages.sortOrder));

    return pages.map((p) => ({
      id: p.id,
      projectId: p.projectId,
      name: p.name,
      slug: p.slug,
      sortOrder: p.sortOrder,
      canvasWidth: p.canvasWidth,
      canvasHeight: p.canvasHeight,
    }));
  }

  /**
   * Creates a new page for a project. Automatically initializes a default page (`/`) if none exist.
   */
  static async createPage(params: {
    projectId: string;
    name: string;
    slug: string;
    canvasWidth?: number;
    canvasHeight?: number;
    sortOrder?: number;
  }): Promise<ProjectPageDTO> {
    const { projectId, name, slug, canvasWidth = 1440, canvasHeight = 1024, sortOrder } = params;

    let order = sortOrder;
    if (typeof order !== "number") {
      const existing = await this.getProjectPages(projectId);
      order = existing.length;
    }

    const [created] = await db
      .insert(projectPages)
      .values({
        projectId,
        name,
        slug,
        canvasWidth,
        canvasHeight,
        sortOrder: order,
      })
      .returning();

    return {
      id: created.id,
      projectId: created.projectId,
      name: created.name,
      slug: created.slug,
      sortOrder: created.sortOrder,
      canvasWidth: created.canvasWidth,
      canvasHeight: created.canvasHeight,
    };
  }

  /**
   * Deletes a page and all its attached semantic tree nodes.
   */
  static async deletePage(projectId: string, pageId: string): Promise<boolean> {
    const deleted = await db
      .delete(projectPages)
      .where(and(eq(projectPages.id, pageId), eq(projectPages.projectId, projectId)))
      .returning();
    return deleted.length > 0;
  }

  /**
   * Fetches the hierarchical semantic tree for a specific page.
   */
  static async getPageTree(pageId: string, buildHierarchy = true): Promise<SemanticNodeDTO[]> {
    const rawNodes = await db
      .select()
      .from(componentTreeNodes)
      .where(eq(componentTreeNodes.pageId, pageId))
      .orderBy(asc(componentTreeNodes.sortOrder));

    const dtos: SemanticNodeDTO[] = rawNodes.map((n) => ({
      id: n.id,
      projectId: n.projectId,
      pageId: n.pageId,
      parentNodeId: n.parentNodeId || null,
      componentDefinitionId: n.componentDefinitionId || null,
      nodeType: n.nodeType,
      nodeName: n.nodeName,
      semanticPropsJson: (() => {
        try { return JSON.parse(n.semanticPropsJson); } catch { return {}; }
      })(),
      sortOrder: n.sortOrder,
    }));

    if (!buildHierarchy) return dtos;

    // Build hierarchical tree (`children` array)
    const nodeMap = new Map<string, SemanticNodeDTO>();
    const roots: SemanticNodeDTO[] = [];

    for (const dto of dtos) {
      dto.children = [];
      nodeMap.set(dto.id, dto);
    }

    for (const dto of dtos) {
      if (dto.parentNodeId && nodeMap.has(dto.parentNodeId)) {
        nodeMap.get(dto.parentNodeId)!.children!.push(dto);
      } else {
        roots.push(dto);
      }
    }

    return roots;
  }

  /**
   * Alias method for getPageTree used by AI Co-Design & Diff Engine.
   */
  static async getTreeJson(projectId: string, pageId?: string | null): Promise<SemanticNodeDTO[]> {
    if (!pageId) {
      const pages = await this.getProjectPages(projectId);
      if (pages.length === 0) return [];
      pageId = pages[0].id;
    }
    return this.getPageTree(pageId, true);
  }

  /**
   * Recursively finds a node by ID in a semantic node tree.
   */
  static findNodeById(nodes: SemanticNodeDTO[], id: string): SemanticNodeDTO | null {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children && node.children.length > 0) {
        const found = this.findNodeById(node.children, id);
        if (found) return found;
      }
    }
    return null;
  }


  /**
   * Adds a single node into the semantic document tree.
   */
  static async addNode(params: {
    projectId: string;
    pageId: string;
    parentNodeId?: string | null;
    componentDefinitionId?: string | null;
    nodeType: string;
    nodeName: string;
    semanticPropsJson: Record<string, any> | string;
    sortOrder?: number;
  }): Promise<SemanticNodeDTO> {
    const {
      projectId,
      pageId,
      parentNodeId = null,
      componentDefinitionId = null,
      nodeType,
      nodeName,
      semanticPropsJson,
      sortOrder = 0,
    } = params;

    const propsStr = typeof semanticPropsJson === "string" ? semanticPropsJson : JSON.stringify(semanticPropsJson);

    const [created] = await db
      .insert(componentTreeNodes)
      .values({
        projectId,
        pageId,
        parentNodeId: parentNodeId || null,
        componentDefinitionId: componentDefinitionId || null,
        nodeType: nodeType.toUpperCase(),
        nodeName,
        semanticPropsJson: propsStr,
        sortOrder,
      })
      .returning();

    return {
      id: created.id,
      projectId: created.projectId,
      pageId: created.pageId,
      parentNodeId: created.parentNodeId || null,
      componentDefinitionId: created.componentDefinitionId || null,
      nodeType: created.nodeType,
      nodeName: created.nodeName,
      semanticPropsJson: (() => {
        try { return JSON.parse(created.semanticPropsJson); } catch { return {}; }
      })(),
      sortOrder: created.sortOrder,
    };
  }

  /**
   * Updates an existing node in the tree.
   */
  static async updateNode(
    nodeId: string,
    updates: {
      nodeName?: string;
      semanticPropsJson?: Record<string, any> | string;
      sortOrder?: number;
      parentNodeId?: string | null;
    }
  ): Promise<SemanticNodeDTO | null> {
    const toSet: Record<string, any> = {};
    if (updates.nodeName !== undefined) toSet.nodeName = updates.nodeName;
    if (updates.sortOrder !== undefined) toSet.sortOrder = updates.sortOrder;
    if (updates.parentNodeId !== undefined) toSet.parentNodeId = updates.parentNodeId;
    if (updates.semanticPropsJson !== undefined) {
      toSet.semanticPropsJson = typeof updates.semanticPropsJson === "string"
        ? updates.semanticPropsJson
        : JSON.stringify(updates.semanticPropsJson);
    }

    const [updated] = await db
      .update(componentTreeNodes)
      .set(toSet)
      .where(eq(componentTreeNodes.id, nodeId))
      .returning();

    if (!updated) return null;

    return {
      id: updated.id,
      projectId: updated.projectId,
      pageId: updated.pageId,
      parentNodeId: updated.parentNodeId || null,
      componentDefinitionId: updated.componentDefinitionId || null,
      nodeType: updated.nodeType,
      nodeName: updated.nodeName,
      semanticPropsJson: (() => {
        try { return JSON.parse(updated.semanticPropsJson); } catch { return {}; }
      })(),
      sortOrder: updated.sortOrder,
    };
  }

  /**
   * Deletes a node by ID. Child nodes whose parent is deleted are cascade deleted or unlinked.
   */
  static async deleteNode(nodeId: string): Promise<boolean> {
    const deleted = await db
      .delete(componentTreeNodes)
      .where(eq(componentTreeNodes.id, nodeId))
      .returning();
    return deleted.length > 0;
  }

  /**
   * Atomically synchronizes or replaces all nodes on a page with a provided node list.
   */
  static async syncPageTree(
    projectId: string,
    pageId: string,
    nodes: Array<{
      id?: string;
      parentNodeId?: string | null;
      componentDefinitionId?: string | null;
      nodeType: string;
      nodeName: string;
      semanticPropsJson: Record<string, any> | string;
      sortOrder: number;
    }>
  ): Promise<SemanticNodeDTO[]> {
    return await db.transaction(async (tx) => {
      // Clear existing nodes for page
      await tx.delete(componentTreeNodes).where(eq(componentTreeNodes.pageId, pageId));

      if (nodes.length === 0) return [];

      const inserted = await tx
        .insert(componentTreeNodes)
        .values(
          nodes.map((n, idx) => ({
            id: n.id || crypto.randomUUID(),
            projectId,
            pageId,
            parentNodeId: n.parentNodeId || null,
            componentDefinitionId: n.componentDefinitionId || null,
            nodeType: n.nodeType.toUpperCase(),
            nodeName: n.nodeName,
            semanticPropsJson: typeof n.semanticPropsJson === "string"
              ? n.semanticPropsJson
              : JSON.stringify(n.semanticPropsJson),
            sortOrder: typeof n.sortOrder === "number" ? n.sortOrder : idx,
          }))
        )
        .returning();

      return inserted.map((i) => ({
        id: i.id,
        projectId: i.projectId,
        pageId: i.pageId,
        parentNodeId: i.parentNodeId || null,
        componentDefinitionId: i.componentDefinitionId || null,
        nodeType: i.nodeType,
        nodeName: i.nodeName,
        semanticPropsJson: (() => {
          try { return JSON.parse(i.semanticPropsJson); } catch { return {}; }
        })(),
        sortOrder: i.sortOrder,
      }));
    });
  }
}
