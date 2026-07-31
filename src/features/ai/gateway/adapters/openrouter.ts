import { AIProviderAdapter, AIGatewayRequest, AIGatewayResponse, ProviderHealthResult } from "../types";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

/**
 * OpenRouterAdapter — Universal AI model proxy (200+ models).
 *
 * Supports: All major models via single API key.
 *   Free models: meta-llama/llama-3.3-70b, google/gemma-3-27b, mistralai/mistral-7b etc.
 *   Paid models: claude-3.5-sonnet, gpt-4o, deepseek/deepseek-r1 etc.
 * Free tier: Yes (several free models available, no credit card required)
 * Best for: Universal fallback routing when primary providers are down.
 *
 * Required env var: OPENROUTER_API_KEY
 */
export class OpenRouterAdapter implements AIProviderAdapter {
  public readonly providerSlug = "openrouter";

  public async execute(request: AIGatewayRequest): Promise<AIGatewayResponse> {
    const startTime = Date.now();
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: "OPENROUTER_API_KEY environment variable is not configured",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }

    try {
      const body: Record<string, any> = {
        model: request.modelIdentifier || "meta-llama/llama-3.3-70b-instruct:free",
        messages: request.messages || [{ role: "user", content: request.prompt || "" }],
        temperature: request.temperature ?? 0.7,
        max_tokens: request.maxTokens ?? 4096,
      };

      if (request.responseFormat === "json") {
        body.response_format = { type: "json_object" };
      }

      const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          "HTTP-Referer": "https://tigdesign.app",
          "X-Title": "Tig Design AI Gateway",
        },
        body: JSON.stringify(body),
      });

      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        const errText = await response.text();
        return {
          success: false,
          providerSlug: this.providerSlug,
          modelIdentifier: request.modelIdentifier,
          error: `OpenRouter API returned status ${response.status}: ${errText}`,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          latencyMs,
        };
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || "";
      const usage = data.usage || {};

      let outputJson: Record<string, any> | undefined;
      if (request.responseFormat === "json") {
        try {
          const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
          outputJson = JSON.parse(jsonMatch ? jsonMatch[1].trim() : content);
        } catch {
          // Keep outputText
        }
      }

      return {
        success: true,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        outputText: content,
        outputJson,
        promptTokens: usage.prompt_tokens || 0,
        completionTokens: usage.completion_tokens || 0,
        totalTokens: usage.total_tokens || 0,
        latencyMs,
      };
    } catch (error: any) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: error?.message || "OpenRouter network request failed",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }
  }

  public async checkHealth(): Promise<ProviderHealthResult> {
    const startTime = Date.now();
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return {
        providerSlug: this.providerSlug,
        status: "DEGRADED",
        latencyMs: 0,
        errorRate: 1.0,
        message: "OPENROUTER_API_KEY not configured",
      };
    }

    try {
      // OpenRouter /auth/key endpoint validates the key
      const response = await fetch(`${OPENROUTER_BASE_URL}/auth/key`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      const latencyMs = Date.now() - startTime;
      if (response.ok) {
        return { providerSlug: this.providerSlug, status: "HEALTHY", latencyMs, errorRate: 0 };
      }
      return { providerSlug: this.providerSlug, status: "DEGRADED", latencyMs, errorRate: 0.5, message: `HTTP ${response.status}` };
    } catch (error: any) {
      return { providerSlug: this.providerSlug, status: "DOWN", latencyMs: Date.now() - startTime, errorRate: 1.0, message: error?.message };
    }
  }
}
