import { ExecutionContext } from "../runtime/context";

/**
 * AI Provider payload details.
 */
export interface AIModelRequest {
  readonly providerSlug: string;
  readonly modelIdentifier: string;
  readonly prompt: string;
  readonly systemPrompt?: string;
  readonly maxTokens?: number;
  readonly temperature?: number;
  readonly responseFormat?: "json" | "text";
}

/**
 * Standard normalized payload returned by the AI Gateway service.
 */
export interface AIModelResponse {
  readonly success: boolean;
  readonly text: string;
  readonly parsedJson?: Record<string, any>;
  readonly latencyMs: number;
  readonly tokensConsumed?: number;
  readonly error?: string;
}

/**
 * Cognitive orchestration agent capability mappings.
 */
export interface IAgentContract {
  readonly agentId: string;
  readonly capabilityCode: string;
  executeAgentTask(
    taskInput: Record<string, any>,
    context: ExecutionContext
  ): Promise<Record<string, any>>;
}
