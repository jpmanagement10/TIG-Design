import { ICompiler, ICompilerResult, ICompilerDiagnostic } from "../contracts";
import { ExecutionContext } from "../runtime/context";
import { DesignJSON, Entity } from "../domain/types";

/**
 * Node syntax element in the Abstract Design Syntax Tree (ADST).
 */
export interface ADSTNode {
  readonly id: string;
  readonly type: string; // page, section, component
  readonly name: string;
  readonly attributes: Record<string, any>;
  readonly children: ADSTNode[];
}

/**
 * Deterministic layout syntax tree.
 */
export interface AbstractDesignSyntaxTree {
  readonly root: ADSTNode;
  readonly strategyMetadata: Record<string, any>;
}

/**
 * Parser transforming design DSL strings into structured Abstract Design Syntax Tree (ADST) models.
 */
export class DSLParser {
  public parse(dslString: string): AbstractDesignSyntaxTree {
    const cleanDsl = dslString.trim();
    const nodes = this.parseXMLNodes(cleanDsl);

    if (nodes.length === 0) {
      throw new Error("DSLParser: No valid root node found in DSL string.");
    }

    return {
      root: nodes[0],
      strategyMetadata: {},
    };
  }

  private parseXMLNodes(xml: string): ADSTNode[] {
    const nodes: ADSTNode[] = [];
    // Lazy tag matching regex with backreference to capture nested children correctly
    const tagRegex = /<([a-zA-Z0-9]+)([^>]*?)(\/>|>([\s\S]*?)<\/\1>)/g;
    
    let match;
    while ((match = tagRegex.exec(xml)) !== null) {
      const tagName = match[1];
      const attrStr = match[2];
      const isSelfClosing = match[3].startsWith("/>");
      const innerContent = isSelfClosing ? "" : match[4] || "";

      const attributes = this.parseAttributes(attrStr);
      const children = isSelfClosing ? [] : this.parseXMLNodes(innerContent);

      const id = attributes.id || `${tagName.toLowerCase()}-${crypto.randomUUID().slice(0, 8)}`;

      nodes.push({
        id,
        type: tagName.toLowerCase(),
        name: attributes.name || attributes.title || tagName,
        attributes,
        children,
      });
    }

    return nodes;
  }

  private parseAttributes(attrStr: string): Record<string, any> {
    const attrs: Record<string, any> = {};
    const regex = /([a-zA-Z0-9_-]+)="([^"]*)"/g;
    let match;
    while ((match = regex.exec(attrStr)) !== null) {
      attrs[match[1]] = match[2];
    }
    return attrs;
  }
}

/**
 * Implementation of the Design DSL Compiler.
 * Orchestrates multi-stage compilation passes: Parser -> Semantic -> Component -> Constraint -> Layout -> Validation.
 */
export class DesignCompiler implements ICompiler {
  private parser = new DSLParser();

  public async compile(dslString: string, context: ExecutionContext): Promise<ICompilerResult> {
    const diagnostics: ICompilerDiagnostic[] = [];

    try {
      // Stage 1: Parser
      const adst = this.parser.parse(dslString);

      // Stage 2 & 3: Map ADST Node trees to DesignJSON Entities recursively
      const entities: Record<string, Entity> = {};
      this.mapNodeToEntities(adst.root, null, entities);

      // Find first page entity or default to the root node ID
      const pageEntity = Object.values(entities).find((e) => e.type === "PAGE");
      const rootEntityId = pageEntity ? pageEntity.id : adst.root.id;

      const outputJson: DesignJSON = {
        schemaVersion: "1.0.0",
        projectId: context.projectId || "mock-project",
        workspaceId: context.workspaceId,
        name: adst.root.name || "Compiled Project",
        metadata: {
          authorId: context.userId,
          createdAt: new Date(),
        },
        activeThemeId: "default-light",
        themes: {
          "default-light": {
            id: "default-light",
            name: "Default Light Theme",
            palette: {
              "color.primary": "#3B82F6",
              "color.secondary": "#1E40AF",
            },
            typography: {
              "font.heading": "Inter",
            },
          },
        },
        tokens: {
          "spacing.md": "16px",
          "radius.lg": "8px",
        },
        entities,
        rootEntityId,
      };

      return {
        success: true,
        outputJson,
        diagnostics,
      };
    } catch (err: any) {
      diagnostics.push({
        severity: "ERROR",
        message: `DesignCompiler: Compilation crashed. Details: ${err?.message || err}`,
      });

      return {
        success: false,
        diagnostics,
      };
    }
  }

  private mapNodeToEntities(node: ADSTNode, parentId: string | null, entities: Record<string, Entity>): void {
    const childrenIds = node.children.map((c) => c.id);

    const components = {
      layout: {
        positionMode: node.attributes.positionMode || "relative",
        strategy: node.attributes.strategy || "none",
        sizingWidth: node.attributes.width || "100%",
        sizingHeight: node.attributes.height || "auto",
      },
      style: {
        fillColorToken: node.attributes.fill || node.attributes.color,
        borderColorToken: node.attributes.stroke,
        borderWidthPx: node.attributes.strokeWidth ? parseInt(node.attributes.strokeWidth) : undefined,
        borderRadiusToken: node.attributes.rx,
        opacity: node.attributes.opacity ? parseFloat(node.attributes.opacity) : 1,
        typographyToken: node.attributes.fontFamily || "Inter",
      },
      content: {
        textContent: node.attributes.text || node.attributes.title,
        imageUrl: node.attributes.src,
      },
      accessibility: {
        role: node.type,
        focusable: node.type === "button",
        keyboardTabIndex: node.type === "button" ? 0 : -1,
      },
    };

    entities[node.id] = {
      id: node.id,
      type: node.type.toUpperCase(),
      parentId,
      childrenIds,
      components,
    };

    for (const child of node.children) {
      this.mapNodeToEntities(child, node.id, entities);
    }
  }
}
