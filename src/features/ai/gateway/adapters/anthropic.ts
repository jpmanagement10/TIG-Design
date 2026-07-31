import { AIProviderAdapter, AIGatewayRequest, AIGatewayResponse, ProviderHealthResult } from "../types";

export class AnthropicAdapter implements AIProviderAdapter {
  public readonly providerSlug = "anthropic";

  public async execute(request: AIGatewayRequest): Promise<AIGatewayResponse> {
    const startTime = Date.now();
    const apiKey = process.env.ANTHROPIC_API_KEY;

    if (!apiKey) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: "ANTHROPIC_API_KEY environment variable is not configured",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }

    try {
      // Separate system messages from user/assistant messages for Claude API
      let systemPrompt = "";
      const messages = (request.messages || [{ role: "user", content: request.prompt || "" }]).filter((m) => {
        if (m.role === "system") {
          systemPrompt += (systemPrompt ? "\n" : "") + m.content;
          return false;
        }
        return true;
      });

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: request.modelIdentifier || "claude-3-5-sonnet-20241022",
          max_tokens: request.maxTokens ?? 4096,
          temperature: request.temperature ?? 0.7,
          ...(systemPrompt ? { system: systemPrompt } : {}),
          messages: messages.map((m) => ({
            role: m.role === "assistant" ? "assistant" : "user",
            content: m.content,
          })),
        }),
      });

      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        const errText = await response.text();
        return {
          success: false,
          providerSlug: this.providerSlug,
          modelIdentifier: request.modelIdentifier,
          error: `Anthropic API returned status ${response.status}: ${errText}`,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          latencyMs,
        };
      }

      const data = await response.json();
      const content = data.content?.[0]?.text || "";
      const usage = data.usage || { input_tokens: 150, output_tokens: 350 };

      let outputJson: Record<string, any> | undefined;
      if (request.responseFormat === "json") {
        try {
          outputJson = JSON.parse(content);
        } catch (e) {
          // Keep outputText if parse fails
        }
      }

      return {
        success: true,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        outputText: content,
        outputJson,
        promptTokens: usage.input_tokens || 150,
        completionTokens: usage.output_tokens || 350,
        totalTokens: (usage.input_tokens || 150) + (usage.output_tokens || 350),
        latencyMs,
      };
    } catch (error: any) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: error?.message || "Anthropic network request failed",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }
  }

  public async checkHealth(): Promise<ProviderHealthResult> {
    const startTime = Date.now();
    const apiKey = process.env.ANTHROPIC_API_KEY;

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
      const response = await fetch("https://api.anthropic.com/v1/models", {
        method: "GET",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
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
