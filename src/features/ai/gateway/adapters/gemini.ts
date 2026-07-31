import { AIProviderAdapter, AIGatewayRequest, AIGatewayResponse, ProviderHealthResult } from "../types";

export class GeminiAdapter implements AIProviderAdapter {
  public readonly providerSlug = "gemini";

  public async execute(request: AIGatewayRequest): Promise<AIGatewayResponse> {
    const startTime = Date.now();
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

    if (!apiKey) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: "GEMINI_API_KEY environment variable is not configured",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }

    try {
      const model = request.modelIdentifier || "gemini-1.5-pro";
      const promptText = request.messages
        ? request.messages.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n\n")
        : request.prompt || "";

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: {
              temperature: request.temperature ?? 0.7,
              maxOutputTokens: request.maxTokens ?? 4096,
              ...(request.responseFormat === "json" ? { responseMimeType: "application/json" } : {}),
            },
          }),
        }
      );

      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        const errText = await response.text();
        return {
          success: false,
          providerSlug: this.providerSlug,
          modelIdentifier: request.modelIdentifier,
          error: `Gemini API returned status ${response.status}: ${errText}`,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          latencyMs,
        };
      }

      const data = await response.json();
      const content = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const usage = data.usageMetadata || {
        promptTokenCount: Math.ceil(promptText.length / 4),
        candidatesTokenCount: Math.ceil(content.length / 4),
        totalTokenCount: Math.ceil((promptText.length + content.length) / 4),
      };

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
        promptTokens: usage.promptTokenCount || 150,
        completionTokens: usage.candidatesTokenCount || 350,
        totalTokens: usage.totalTokenCount || 500,
        latencyMs,
      };
    } catch (error: any) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: error?.message || "Gemini network request failed",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }
  }

  public async checkHealth(): Promise<ProviderHealthResult> {
    const startTime = Date.now();
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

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
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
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
