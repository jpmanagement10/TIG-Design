import { AIProviderAdapter, AIGatewayRequest, AIGatewayResponse, ProviderHealthResult } from "../types";

const GITHUB_MODELS_BASE_URL = "https://models.inference.ai.azure.com";

/**
 * GitHubModelsAdapter — GitHub AI Models Marketplace (free for GitHub accounts).
 *
 * Supports: GPT-4o, DeepSeek-R1, Llama-3.3-70B, Mistral-Large, Phi-4, Cohere Command R+.
 * Free tier: Yes (GitHub account required)
 * Best for: Orchestration, requirement analysis, accessibility checks.
 *
 * Required env var: GITHUB_TOKEN
 */
export class GitHubModelsAdapter implements AIProviderAdapter {
  public readonly providerSlug = "github-models";

  public async execute(request: AIGatewayRequest): Promise<AIGatewayResponse> {
    const startTime = Date.now();
    const token = process.env.GITHUB_TOKEN;

    if (!token) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: "GITHUB_TOKEN environment variable is not configured",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }

    try {
      const body: Record<string, any> = {
        model: request.modelIdentifier || "gpt-4o",
        messages: request.messages || [{ role: "user", content: request.prompt || "" }],
        temperature: request.temperature ?? 0.7,
        max_tokens: request.maxTokens ?? 4096,
      };

      // JSON mode available for gpt-4o and select models
      if (request.responseFormat === "json" && body.model.startsWith("gpt")) {
        body.response_format = { type: "json_object" };
      }

      const response = await fetch(`${GITHUB_MODELS_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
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
          error: `GitHub Models API returned status ${response.status}: ${errText}`,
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
        error: error?.message || "GitHub Models network request failed",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }
  }

  public async checkHealth(): Promise<ProviderHealthResult> {
    const startTime = Date.now();
    const token = process.env.GITHUB_TOKEN;

    if (!token) {
      return {
        providerSlug: this.providerSlug,
        status: "DEGRADED",
        latencyMs: 0,
        errorRate: 1.0,
        message: "GITHUB_TOKEN not configured",
      };
    }

    try {
      // GitHub Models uses Azure OpenAI under the hood.
      // Validate by sending a minimal chat completion with max_tokens=1
      const response = await fetch(`${GITHUB_MODELS_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: "hi" }],
          max_tokens: 1,
        }),
      });
      const latencyMs = Date.now() - startTime;
      if (response.ok || response.status === 200) {
        return { providerSlug: this.providerSlug, status: "HEALTHY", latencyMs, errorRate: 0 };
      }
      return { providerSlug: this.providerSlug, status: "DEGRADED", latencyMs, errorRate: 0.5, message: `HTTP ${response.status}` };
    } catch (error: any) {
      return { providerSlug: this.providerSlug, status: "DOWN", latencyMs: Date.now() - startTime, errorRate: 1.0, message: error?.message };
    }
  }
}
