import { ResolvedDesignTokens } from "@/features/design-system/token-engine";

export interface SemanticValidationResult {
  isValid: boolean;
  repairedTree: any[];
  errors: string[];
}

export class SemanticValidator {
  private static DEFAULT_SCHEMA_VERSION = "1.0.0";

  /**
   * Validates and auto-repairs a semantic tree hierarchy.
   */
  static validateAndRepair(
    tree: any[] | null | undefined,
    tokens: ResolvedDesignTokens,
    canvasWidth = 1440,
    canvasHeight = 2400
  ): SemanticValidationResult {
    const errors: string[] = [];
    const repairedTree: any[] = [];

    if (!tree || !Array.isArray(tree)) {
      errors.push("Invalid tree structure: root must be an array of semantic nodes");
      return { isValid: false, repairedTree: [], errors };
    }

    let sortOrder = 0;

    for (const node of tree) {
      if (!node || typeof node !== "object") {
        errors.push("Invalid node: node must be a JSON object");
        continue;
      }

      // 1. Version checking & migration
      const schemaVersion = node.schemaVersion || this.DEFAULT_SCHEMA_VERSION;
      if (schemaVersion !== this.DEFAULT_SCHEMA_VERSION) {
        // Future migrations can be implemented here
        node.schemaVersion = this.DEFAULT_SCHEMA_VERSION;
      }

      const repairedNode = { ...node };

      // 2. Ensure unique ID
      if (!repairedNode.id || typeof repairedNode.id !== "string") {
        repairedNode.id = crypto.randomUUID();
      }

      // 3. Ensure type
      if (!repairedNode.type || typeof repairedNode.type !== "string") {
        repairedNode.type = "CONTAINER";
      }

      // 4. Name fallback
      repairedNode.name = repairedNode.name || `${repairedNode.type} Node`;
      repairedNode.sortOrder = typeof repairedNode.sortOrder === "number" ? repairedNode.sortOrder : sortOrder++;

      // 5. Children Array validation & repair
      const children = Array.isArray(repairedNode.children) ? repairedNode.children : [];
      repairedNode.children = children
        .map((child: any, idx: number) => {
          if (!child || typeof child !== "object") return null;

          const repairedChild = { ...child };

          // Missing ID
          if (!repairedChild.id) {
            repairedChild.id = crypto.randomUUID();
          }

          // Type defaults
          if (!repairedChild.type) {
            repairedChild.type = "TEXT";
          }

          // Safe coordinates / dimensions
          if (typeof repairedChild.width !== "number" && typeof repairedChild.width !== "string") {
            repairedChild.width = 150;
          }
          if (typeof repairedChild.height !== "number" && typeof repairedChild.height !== "string") {
            repairedChild.height = 40;
          }

          // Text properties
          if (repairedChild.type === "TEXT" || repairedChild.type === "HEADING") {
            repairedChild.text = repairedChild.text || "Text Element";
            repairedChild.fontSize = typeof repairedChild.fontSize === "number" ? repairedChild.fontSize : 18;
          }

          return repairedChild;
        })
        .filter(Boolean);

      // Avoid overlapping of adjacent blocks by shifting top values if needed
      this.resolveRelativeSpacing(repairedNode.children);

      repairedTree.push(repairedNode);
    }

    return {
      isValid: errors.length === 0,
      repairedTree,
      errors,
    };
  }

  /**
   * Resolves simple overlap spacing layout issues in compiled children nodes.
   */
  private static resolveRelativeSpacing(children: any[]) {
    let currentOffset = 0;
    for (const child of children) {
      if (child.layoutPosition === "absolute") continue;
      
      // Enforce margin/padding properties safely
      const topMargin = typeof child.marginTop === "number" ? child.marginTop : 10;
      currentOffset += topMargin;
      
      // Auto-reposition child relative coordinate to avoid collision
      child.resolvedTopOffset = currentOffset;
      
      const childHeight = typeof child.height === "number" ? child.height : 40;
      currentOffset += childHeight;
    }
  }
}
