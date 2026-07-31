import { AIGatewayService } from "../gateway/ai-gateway";
import { ModelRoutingEngine } from "../routing/model-router";

export interface EmbeddingResult {
  text: string;
  embedding: number[];
  dimensions: number;
}

export interface RerankResult {
  rankings: Array<{ index: number; score: number }>;
}

/**
 * EmbeddingPipeline — Dense vector embedding & multimodal reranking pipeline using Nemotron Embed & Llama Nemotron Rerank VL.
 */
export class EmbeddingPipeline {
  /**
   * Generates dense vector embeddings for prompts, templates, generated pages, components, and design systems.
   */
  public static async generateEmbedding(text: string): Promise<EmbeddingResult> {
    const route = await ModelRoutingEngine.resolveRoute("SEMANTIC_SEARCH");

    const response = await AIGatewayService.execute({
      ...route.primaryRequest,
      prompt: text,
      inputPayload: { input: text },
    });

    const vector = response.outputEmbedding || [];

    return {
      text,
      embedding: vector,
      dimensions: vector.length || 1024,
    };
  }

  /**
   * Reranks candidate templates, components, or documents against a query string.
   */
  public static async rerankCandidates(query: string, documents: string[]): Promise<RerankResult> {
    const route = await ModelRoutingEngine.resolveRoute("MULTIMODAL_RERANK");

    const response = await AIGatewayService.execute({
      ...route.primaryRequest,
      prompt: query,
      inputPayload: { query, documents },
    });

    return {
      rankings: response.outputRerank?.rankings || [],
    };
  }
}
