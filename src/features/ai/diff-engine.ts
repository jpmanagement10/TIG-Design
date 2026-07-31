import { db } from "@/db/drizzle";
import { aiLearningFeedback } from "@/db/schema";
import { SemanticTreeService } from "@/features/editor/tree-service";
import { CoDesignSuggestion } from "@/features/ai/co-design";

export interface DiffOperation {
  type: "ADD" | "REMOVE" | "UPDATE" | "REORDER";
  nodeId: string;
  nodeName: string;
  changes?: Record<string, { before: any; after: any }>;
  summary: string;
}

export class DiffSuggestionEngine {
  /**
   * Compares two lists of flat or hierarchical semantic tree nodes
   * and computes a list of granular diff operations and explanations.
   */
  public static computeSemanticDiff(beforeNodes: Array<any>, afterNodes: Array<any>): Array<DiffOperation> {
    const flatten = (nodes: any[]): Map<string, any> => {
      const map = new Map<string, any>();
      const traverse = (list: any[]) => {
        for (const n of list) {
          if (n && n.id) {
            map.set(n.id, n);
          }
          if (n && Array.isArray(n.children)) {
            traverse(n.children);
          }
        }
      };
      traverse(nodes);
      return map;
    };

    const beforeMap = flatten(beforeNodes);
    const afterMap = flatten(afterNodes);
    const diffs: DiffOperation[] = [];

    // Check for REMOVE and UPDATE
    for (const [id, beforeNode] of Array.from(beforeMap.entries())) {
      const afterNode = afterMap.get(id);
      if (!afterNode) {
        diffs.push({
          type: "REMOVE",
          nodeId: id,
          nodeName: beforeNode.nodeName || beforeNode.name || "Unnamed Node",
          summary: `Removed node "${beforeNode.nodeName || beforeNode.name}"`,
        });
      } else {
        // Compare semantic properties / name
        const changes: Record<string, { before: any; after: any }> = {};
        let hasChanged = false;

        if (beforeNode.nodeName !== afterNode.nodeName && (beforeNode.nodeName || afterNode.nodeName)) {
          changes.nodeName = { before: beforeNode.nodeName, after: afterNode.nodeName };
          hasChanged = true;
        }

        const bProps = beforeNode.semanticPropsJson || beforeNode;
        const aProps = afterNode.semanticPropsJson || afterNode;

        const propKeys = new Set([...Object.keys(bProps), ...Object.keys(aProps)]);
        for (const key of Array.from(propKeys)) {
          if (["id", "children", "parentNodeId", "sortOrder"].includes(key)) continue;
          const bVal = JSON.stringify(bProps[key]);
          const aVal = JSON.stringify(aProps[key]);
          if (bVal !== aVal) {
            changes[key] = { before: bProps[key], after: aProps[key] };
            hasChanged = true;
          }
        }

        if (hasChanged) {
          diffs.push({
            type: "UPDATE",
            nodeId: id,
            nodeName: afterNode.nodeName || afterNode.name || "Unnamed Node",
            changes,
            summary: `Updated properties (${Object.keys(changes).join(", ")}) on "${afterNode.nodeName || afterNode.name}"`,
          });
        }
      }
    }

    // Check for ADD
    for (const [id, afterNode] of Array.from(afterMap.entries())) {
      if (!beforeMap.has(id)) {
        diffs.push({
          type: "ADD",
          nodeId: id,
          nodeName: afterNode.nodeName || afterNode.name || "Unnamed Node",
          summary: `Added new node "${afterNode.nodeName || afterNode.name}" (${afterNode.nodeType || afterNode.type})`,
        });
      }
    }

    return diffs;
  }

  /**
   * Applies an AI Co-Design suggestion directly to the document tree via SemanticTreeService,
   * and records immutable learning feedback for AI training metrics.
   */
  public static async applySuggestion(params: {
    projectId: string;
    pageId: string;
    generationId?: string | null;
    suggestion: CoDesignSuggestion;
    promptUsed: string;
    acceptanceStatus: "ACCEPTED" | "REJECTED" | "MODIFIED";
    userRating?: number;
  }) {
    const { projectId, pageId, generationId = null, suggestion, promptUsed, acceptanceStatus, userRating = 5 } = params;

    let appliedResult = null;

    if (acceptanceStatus === "ACCEPTED" || acceptanceStatus === "MODIFIED") {
      if (suggestion.actionType === "UPDATE_NODE" && suggestion.targetNodeId && suggestion.proposedNodeData) {
        appliedResult = await SemanticTreeService.updateNode(suggestion.targetNodeId, {
          nodeName: suggestion.proposedNodeData.nodeName || suggestion.proposedNodeData.name,
          semanticPropsJson: suggestion.proposedNodeData.semanticPropsJson || suggestion.proposedNodeData,
        });
      } else if (suggestion.actionType === "ADD_NODE" && suggestion.proposedNodeData) {
        appliedResult = await SemanticTreeService.addNode({
          projectId,
          pageId,
          parentNodeId: suggestion.parentNodeId || suggestion.targetNodeId || null,
          nodeType: suggestion.proposedNodeData.nodeType || suggestion.proposedNodeData.type || "CONTAINER",
          nodeName: suggestion.proposedNodeData.nodeName || suggestion.proposedNodeData.name || "New Element",
          semanticPropsJson: suggestion.proposedNodeData.semanticPropsJson || suggestion.proposedNodeData,
          sortOrder: suggestion.proposedNodeData.sortOrder || 0,
        });
      } else if (suggestion.actionType === "DELETE_NODE" && suggestion.targetNodeId) {
        const success = await SemanticTreeService.deleteNode(suggestion.targetNodeId);
        appliedResult = { deleted: success, id: suggestion.targetNodeId };
      } else if (suggestion.actionType === "REPLACE_TREE" && Array.isArray(suggestion.proposedNodeData)) {
        const formatted = suggestion.proposedNodeData.map((n: any, idx: number) => ({
          id: n.id || crypto.randomUUID(),
          parentNodeId: n.parentNodeId || null,
          componentDefinitionId: n.componentDefinitionId || null,
          nodeType: n.nodeType || n.type || "SECTION",
          nodeName: n.nodeName || n.name || `Section ${idx + 1}`,
          semanticPropsJson: n.semanticPropsJson || n,
          sortOrder: n.sortOrder ?? idx,
        }));
        appliedResult = await SemanticTreeService.syncPageTree(projectId, pageId, formatted);
      }
    }

    // Record AI learning feedback
    const [feedbackRecord] = await db
      .insert(aiLearningFeedback)
      .values({
        generationId: generationId || null,
        projectId,
        promptUsed,
        outputLayoutJson: JSON.stringify(suggestion.proposedNodeData || {}),
        designerEditsJson: acceptanceStatus === "MODIFIED" ? JSON.stringify(appliedResult || {}) : null,
        rating: userRating,
        acceptanceStatus,
      })
      .returning();

    return {
      appliedResult,
      feedbackRecord,
    };
  }
}
