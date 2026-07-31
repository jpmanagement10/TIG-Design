import { AIProviderAdapter, AIGatewayRequest, AIGatewayResponse, ProviderHealthResult } from "../types";

const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

/**
 * GroqAdapter — Groq Cloud inference engine.
 *
 * Supports: Kimi K2, DeepSeek R1, Llama 3.3 70B, Qwen QwQ 32B, Gemma 2 9B.
 * Free tier: Yes (via console.groq.com)
 * Best for: Code generation (fastest inference), copywriting, orchestration.
 *
 * Required env var: GROQ_API_KEY
 */
export class GroqAdapter implements AIProviderAdapter {
  public readonly providerSlug = "groq";

  public async execute(request: AIGatewayRequest): Promise<AIGatewayResponse> {
    const startTime = Date.now();
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: "GROQ_API_KEY environment variable is not configured",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }

    try {
      const body: Record<string, any> = {
        model: request.modelIdentifier || "moonshotai/kimi-k2-instruct",
        messages: request.messages || [{ role: "user", content: request.prompt || "" }],
        temperature: request.temperature ?? 0.6,
        max_tokens: request.maxTokens ?? 8192,
      };

      // Groq does not support JSON mode for all models, only apply for compatible ones
      const jsonCompatibleModels = [
        "llama-3.3-70b-versatile",
        "llama3-70b-8192",
        "mixtral-8x7b-32768",
        "gemma2-9b-it",
      ];
      if (request.responseFormat === "json" && jsonCompatibleModels.includes(body.model)) {
        body.response_format = { type: "json_object" };
      }

      const response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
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
          error: `Groq API returned status ${response.status}: ${errText}`,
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
          // Extract JSON from markdown code fences if present
          const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
          outputJson = JSON.parse(jsonMatch ? jsonMatch[1].trim() : content);
        } catch {
          // Fallback: keep outputText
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
        error: error?.message || "Groq network request failed",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }
  }

  public async checkHealth(): Promise<ProviderHealthResult> {
    const startTime = Date.now();
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return {
        providerSlug: this.providerSlug,
        status: "DEGRADED",
        latencyMs: 0,
        errorRate: 1.0,
        message: "GROQ_API_KEY not configured",
      };
    }

    try {
      const response = await fetch(`${GROQ_BASE_URL}/models`, {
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
