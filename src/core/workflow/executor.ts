import { 
  WorkflowDefinition, 
  WorkflowNode, 
  WorkflowEdge, 
  WorkflowExecutionState 
} from "./engine";

export type WorkflowHandler = (contextData: any) => Promise<any>;

/**
 * Robust execution coordinator for state-machine workflow graphs.
 * Orchestrates linear state progressions, conditional branch evaluations, and execution tracking.
 */
export class WorkflowExecutor {
  private handlers = new Map<string, WorkflowHandler>();

  /**
   * Register a custom handler block triggered by handlerKey values.
   */
  public registerHandler(key: string, handler: WorkflowHandler): void {
    this.handlers.set(key, handler);
  }

  /**
   * Executes a defined workflow graph to completion or failure, tracking transitions.
   */
  public async execute(
    definition: WorkflowDefinition,
    initialContext: any = {}
  ): Promise<WorkflowExecutionState> {
    const instanceId = crypto.randomUUID();
    const historyNodeIds: string[] = [];
    let currentNodeId = definition.entryNodeId;
    let contextData = { ...initialContext };
    let status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED" = "RUNNING";
    let errorMessage: string | undefined = undefined;

    try {
      while (currentNodeId && status === "RUNNING") {
        historyNodeIds.push(currentNodeId);
        const node = definition.nodes[currentNodeId];

        if (!node) {
          throw new Error(`WorkflowExecutor: Node with ID '${currentNodeId}' not defined in workflow graph.`);
        }

        // 1. Process node action / execution
        if (node.handlerKey) {
          const handler = this.handlers.get(node.handlerKey);
          if (!handler) {
            throw new Error(`WorkflowExecutor: No handler registered for handlerKey '${node.handlerKey}'`);
          }
          // Update context values returned from node execution handler
          const output = await handler(contextData);
          contextData = { ...contextData, ...output };
        }

        // 2. Determine next transition state node
        const outgoingEdges = definition.edges.filter((e) => e.fromNodeId === currentNodeId);

        if (outgoingEdges.length === 0) {
          // Terminal node reached
          status = "COMPLETED";
          break;
        }

        let nextNodeId: string | null = null;

        if (node.type === "CONDITION") {
          // Branch verification logic based on edge conditions
          for (const edge of outgoingEdges) {
            if (edge.conditionExpression && this.evaluateCondition(edge.conditionExpression, contextData)) {
              nextNodeId = edge.toNodeId;
              break;
            }
          }
          // Default fallback edge if no condition evaluated to true
          if (!nextNodeId) {
            const fallbackEdge = outgoingEdges.find((e) => !e.conditionExpression);
            if (fallbackEdge) {
              nextNodeId = fallbackEdge.toNodeId;
            } else {
              throw new Error(`WorkflowExecutor: Condition node '${node.id}' had no matching condition transition path.`);
            }
          }
        } else {
          // Standard linear transition path
          nextNodeId = outgoingEdges[0].toNodeId;
        }

        currentNodeId = nextNodeId || "";
      }
    } catch (err: any) {
      status = "FAILED";
      errorMessage = err?.message || String(err);
      console.error(`WorkflowExecutor [Instance ${instanceId}] failed:`, err);
    }

    return {
      instanceId,
      workflowId: definition.id,
      status,
      currentNodeId,
      historyNodeIds,
      contextDataJson: JSON.stringify(contextData),
      errorMessage,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  /**
   * Safely evaluates transition criteria equations (e.g. "credits > 0") against context data.
   */
  private evaluateCondition(expression: string, context: any): boolean {
    try {
      // Build safe scope evaluator utilizing context properties
      const keys = Object.keys(context);
      const vals = Object.values(context);
      const fn = new Function(...keys, `return (${expression});`);
      return !!fn(...vals);
    } catch (e) {
      console.warn(`WorkflowExecutor: Failed to evaluate condition expression '${expression}':`, e);
      return false;
    }
  }
}
