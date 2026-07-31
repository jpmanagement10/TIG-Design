/**
 * A single state execution node in the platform workflow graph.
 */
export interface WorkflowNode {
  readonly id: string;
  readonly name: string;
  readonly type: "STATE" | "ACTION" | "CONDITION" | "FORK" | "JOIN";
  readonly handlerKey: string; // Resolves to runtime handler registered with Platform Kernel
}

/**
 * Direct connection linking two nodes in the workflow execution engine.
 */
export interface WorkflowEdge {
  readonly id: string;
  readonly fromNodeId: string;
  readonly toNodeId: string;
  readonly conditionExpression?: string; // Logical criteria verified before transition
}

/**
 * Declarative workflow mapping used by agents and orchestrations.
 */
export interface WorkflowDefinition {
  readonly id: string;
  readonly name: string;
  readonly entryNodeId: string;
  readonly nodes: Record<string, WorkflowNode>;
  readonly edges: WorkflowEdge[];
}

/**
 * Execution progress tracker for a running workflow instance.
 */
export interface WorkflowExecutionState {
  readonly instanceId: string;
  readonly workflowId: string;
  readonly status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  readonly currentNodeId: string;
  readonly historyNodeIds: string[];
  readonly contextDataJson: string;
  readonly errorMessage?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
