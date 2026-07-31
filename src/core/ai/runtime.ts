import { ExecutionContext } from "../runtime/context";
import { IAgentContract } from "./types";

/**
 * Prompt composing helper.
 * Compiles reusable layers: Platform system prompt, module instructions, project/brand contexts.
 */
export class PromptBuilder {
  private layers: string[] = [];

  public appendLayer(layer: string): this {
    if (layer) {
      this.layers.push(layer.trim());
    }
    return this;
  }

  public build(): string {
    return this.layers.join("\n\n");
  }
}

/**
 * Execution runtime mapping cognitive agents and execution validation checks.
 */
export class AgentRuntime {
  private agents = new Map<string, IAgentContract>();

  public registerAgent(agent: IAgentContract): void {
    if (this.agents.has(agent.agentId)) {
      throw new Error(`AgentRuntime: Agent '${agent.agentId}' is already registered.`);
    }
    this.agents.set(agent.agentId, agent);
  }

  public async runAgent(
    agentId: string,
    input: Record<string, any>,
    context: ExecutionContext
  ): Promise<Record<string, any>> {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`AgentRuntime: Agent '${agentId}' not registered.`);
    }

    // Run the agent task
    return await agent.executeAgentTask(input, context);
  }
}
