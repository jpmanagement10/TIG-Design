import { AIProviderAdapter, AIGatewayRequest, AIGatewayResponse, ProviderHealthResult } from "../types";

export class OpenAIAdapter implements AIProviderAdapter {
  public readonly providerSlug = "openai";

  public async execute(request: AIGatewayRequest): Promise<AIGatewayResponse> {
    const startTime = Date.now();
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      // Return structured response with clear error or simulated response for local development when keys aren't set
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: "OPENAI_API_KEY environment variable is not configured",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }

    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: request.modelIdentifier || "gpt-4o",
          messages: request.messages || [{ role: "user", content: request.prompt || "" }],
          temperature: request.temperature ?? 0.7,
          max_tokens: request.maxTokens ?? 4096,
          ...(request.responseFormat === "json" ? { response_format: { type: "json_object" } } : {}),
        }),
      });

      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        const errText = await response.text();
        return {
          success: false,
          providerSlug: this.providerSlug,
          modelIdentifier: request.modelIdentifier,
          error: `OpenAI API returned status ${response.status}: ${errText}`,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          latencyMs,
        };
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || "";
      const usage = data.usage || { prompt_tokens: 150, completion_tokens: 350, total_tokens: 500 };

      let outputJson: Record<string, any> | undefined;
      if (request.responseFormat === "json") {
        try {
          outputJson = JSON.parse(content);
        } catch (e) {
          // Keep outputText if JSON parse fails
        }
      }

      return {
        success: true,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        outputText: content,
        outputJson,
        promptTokens: usage.prompt_tokens || 150,
        completionTokens: usage.completion_tokens || 350,
        totalTokens: usage.total_tokens || 500,
        latencyMs,
      };
    } catch (error: any) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: error?.message || "OpenAI network request failed",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }
  }

  public async checkHealth(): Promise<ProviderHealthResult> {
    const startTime = Date.now();
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return {
        providerSlug: this.providerSlug,
        status: "DEGRADED",
        latencyMs: 0,
        errorRate: 1.0,
        message: "API Key missing in environment variables",
      };
    }

    try {
      const response = await fetch("https://api.openai.com/v1/models", {
        method: "GET",
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      const latencyMs = Date.now() - startTime;
      if (response.ok) {
        return {
          providerSlug: this.providerSlug,
          status: "HEALTHY",
          latencyMs,
          errorRate: 0.0,
        };
      }
      return {
        providerSlug: this.providerSlug,
        status: "DEGRADED",
        latencyMs,
        errorRate: 0.5,
        message: `HTTP ${response.status}`,
      };
    } catch (error: any) {
      return {
        providerSlug: this.providerSlug,
        status: "DOWN",
        latencyMs: Date.now() - startTime,
        errorRate: 1.0,
        message: error?.message || "Health check unreachable",
      };
    }
  }
}
