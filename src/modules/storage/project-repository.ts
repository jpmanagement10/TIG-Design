import { ProjectRepository } from "@/core/contracts/repositories";
import { ExecutionContext } from "@/core/runtime/context";
import { DesignJSON, Entity, ComponentBag } from "@/core/domain/types";
import { db } from "@/db/drizzle";
import { projects, projectPages, componentTreeNodes } from "@/db/schema";
import { eq, and } from "drizzle-orm";

/**
 * Concrete Drizzle-ORM based implementation of the ProjectRepository.
 * Handles serialization/deserialization of hierarchical component graphs into relational rows.
 */
export class SqlProjectRepository implements ProjectRepository {
  /**
   * Retrieves a project, its pages, and component nodes, mapping them to canonical DesignJSON.
   */
  public async findById(id: string, context: ExecutionContext): Promise<DesignJSON | null> {
    // 1. Fetch project root metadata
    const [projectRow] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id));

    if (!projectRow) {
      return null;
    }

    // Zero-trust boundary check: acting user must own the project
    if (projectRow.userId !== context.userId) {
      throw new Error(`SqlProjectRepository: Zero-trust rejection. User ${context.userId} cannot read project ${id}`);
    }

    // 2. Fetch pages and layout tree nodes
    const pagesList = await db
      .select()
      .from(projectPages)
      .where(eq(projectPages.projectId, id));

    const nodesList = await db
      .select()
      .from(componentTreeNodes)
      .where(eq(componentTreeNodes.projectId, id));

    const entities: Record<string, Entity> = {};

    // 3. Map pages to parent logical entities
    for (const page of pagesList) {
      entities[page.id] = {
        id: page.id,
        type: "Page",
        parentId: null,
        childrenIds: nodesList.filter((n) => n.pageId === page.id && !n.parentNodeId).map((n) => n.id),
        components: {
          layout: {
            positionMode: "relative",
            strategy: "none",
            sizingWidth: `${page.canvasWidth}px`,
            sizingHeight: `${page.canvasHeight}px`,
          },
          metadata: {
            createdAt: page.createdAt,
            lastModified: page.createdAt,
            version: 1,
            authorId: projectRow.userId,
          },
        },
      };
    }

    // 4. Map components and elements to child entities in ECS format
    for (const node of nodesList) {
      let parsedProps: Record<string, any> = {};
      try {
        parsedProps = JSON.parse(node.semanticPropsJson);
      } catch {
        parsedProps = {};
      }

      const components: ComponentBag = {
        layout: {
          positionMode: parsedProps.positionMode || "relative",
          strategy: parsedProps.strategy || "none",
          sizingWidth: parsedProps.width,
          sizingHeight: parsedProps.height,
        },
        style: {
          fillColorToken: parsedProps.fillColorToken || parsedProps.fill,
          borderColorToken: parsedProps.borderColorToken || parsedProps.stroke,
          borderWidthPx: parsedProps.borderWidthPx || parsedProps.strokeWidth,
          borderRadiusToken: parsedProps.borderRadiusToken,
          opacity: parsedProps.opacity,
          typographyToken: parsedProps.typographyToken || parsedProps.fontFamily,
        },
        content: {
          textContent: parsedProps.textContent || parsedProps.text,
          imageUrl: parsedProps.imageUrl || parsedProps.src,
          linkUrl: parsedProps.linkUrl,
        },
        accessibility: {
          role: node.nodeType.toLowerCase(),
          focusable: node.nodeType === "BUTTON",
          keyboardTabIndex: node.nodeType === "BUTTON" ? 0 : -1,
        },
      };

      entities[node.id] = {
        id: node.id,
        type: node.nodeType,
        parentId: node.parentNodeId || node.pageId,
        childrenIds: nodesList.filter((n) => n.parentNodeId === node.id).map((n) => n.id),
        components,
      };
    }

    return {
      schemaVersion: "1.0.0",
      projectId: projectRow.id,
      workspaceId: projectRow.workspaceId || context.workspaceId,
      name: projectRow.name,
      metadata: {
        description: "Decoupled relational DesignJSON representation",
        category: "web",
        authorId: projectRow.userId,
        createdAt: projectRow.createdAt,
      },
      activeThemeId: "default-light",
      themes: {
        "default-light": {
          id: "default-light",
          name: "Default Light Theme",
          palette: {
            "color.primary": "#3B82F6",
          },
          typography: {
            "font.heading": "Inter",
          },
        },
      },
      tokens: {},
      entities,
      rootEntityId: pagesList[0]?.id || "root-page-placeholder",
    };
  }

  /**
   * Serializes and persists a DesignJSON payload to pages and tree node rows.
   */
  public async save(projectId: string, data: DesignJSON, context: ExecutionContext): Promise<void> {
    const [projectRow] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId));

    if (!projectRow) {
      throw new Error(`SqlProjectRepository: Project ${projectId} not found.`);
    }

    // Zero-trust boundary check: acting user must own the project
    if (projectRow.userId !== context.userId) {
      throw new Error(`SqlProjectRepository: Zero-trust rejection. User ${context.userId} cannot modify project ${projectId}`);
    }

    await db.transaction(async (tx) => {
      // 1. Update project root
      await tx
        .update(projects)
        .set({
          name: data.name,
          updatedAt: new Date(),
        })
        .where(eq(projects.id, projectId));

      // 2. Insert or update page entities
      for (const entity of Object.values(data.entities)) {
        if (entity.type === "Page") {
          const widthStr = entity.components.layout?.sizingWidth || "1440";
          const heightStr = entity.components.layout?.sizingHeight || "1024";
          const canvasWidth = parseInt(widthStr.replace("px", "")) || 1440;
          const canvasHeight = parseInt(heightStr.replace("px", "")) || 1024;

          await tx
            .insert(projectPages)
            .values({
              id: entity.id,
              projectId,
              name: "Page",
              slug: "/",
              canvasWidth,
              canvasHeight,
              sortOrder: 0,
            })
            .onConflictDoUpdate({
              target: projectPages.id,
              set: {
                canvasWidth,
                canvasHeight,
              },
            });
        } else {
          // 3. Serialize components metadata back to Drizzle componentTreeNodes
          const semanticProps = {
            positionMode: entity.components.layout?.positionMode,
            strategy: entity.components.layout?.strategy,
            width: entity.components.layout?.sizingWidth,
            height: entity.components.layout?.sizingHeight,
            fill: entity.components.style?.fillColorToken,
            stroke: entity.components.style?.borderColorToken,
            strokeWidth: entity.components.style?.borderWidthPx,
            text: entity.components.content?.textContent,
            src: entity.components.content?.imageUrl,
            linkUrl: entity.components.content?.linkUrl,
          };

          await tx
            .insert(componentTreeNodes)
            .values({
              id: entity.id,
              projectId,
              pageId: entity.parentId || "",
              parentNodeId:
                entity.parentId === "root" || entity.parentId?.startsWith("page") ? null : entity.parentId,
              nodeType: entity.type,
              nodeName: entity.type,
              semanticPropsJson: JSON.stringify(semanticProps),
              sortOrder: 0,
            })
            .onConflictDoUpdate({
              target: componentTreeNodes.id,
              set: {
                parentNodeId:
                  entity.parentId === "root" || entity.parentId?.startsWith("page") ? null : entity.parentId,
                nodeType: entity.type,
                semanticPropsJson: JSON.stringify(semanticProps),
              },
            });
        }
      }
    });
  }

  /**
   * Deletes a project.
   */
  public async delete(id: string, context: ExecutionContext): Promise<void> {
    const [projectRow] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id));

    if (!projectRow) return;

    if (projectRow.userId !== context.userId) {
      throw new Error(`SqlProjectRepository: Zero-trust rejection. User ${context.userId} cannot delete project ${id}`);
    }

    await db.delete(projects).where(eq(projects.id, id));
  }
}
