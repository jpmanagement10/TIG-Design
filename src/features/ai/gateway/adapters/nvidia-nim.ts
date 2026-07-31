import { AIProviderAdapter, AIGatewayRequest, AIGatewayResponse, ProviderHealthResult } from "../types";

const NVIDIA_CHAT_BASE_URL = "https://integrate.api.nvidia.com/v1";
const NVIDIA_IMAGE_BASE_URL = "https://ai.api.nvidia.com/v1/genai";
const NVIDIA_CV_BASE_URL = "https://ai.api.nvidia.com/v1/cv";

/**
 * NvidiaNimAdapter — Comprehensive NVIDIA NIM & AI Platform Adapter.
 *
 * Supports (Reasoning & LLM):
 * - Nemotron 3 Ultra 550B (nvidia/nemotron-3-ultra-550b-a55b)
 * - DeepSeek V4 Flash (deepseek-ai/deepseek-v4-flash)
 * - DeepSeek V4 Pro (deepseek-ai/deepseek-v4-pro)
 * - Llama 3.3 70B Instruct (meta/llama-3.3-70b-instruct)
 *
 * Supports (Vision & Multimodal):
 * - Nemotron Nano Omni (nvidia/nemotron-nano-omni)
 * - Nemotron Nano Omni Reasoning (nvidia/nemotron-3-nano-omni-30b-a3b-reasoning)
 * - NemoRetriever Page Elements v2 (nvidia/nemoretriever-page-elements-v2)
 * - Llama Nemotron Rerank VL 1B v2 (nvidia/llama-nemotron-rerank-vl-1b-v2)
 * - Nemotron OCR v2 (nvidia/nemotron-ocr-v2)
 *
 * Supports (Embeddings & Rerank):
 * - Nemotron Embed (nvidia/nemotron-3-embed-1b)
 *
 * Supports (Image Generation):
 * - Stability AI SD 3.5 Large (stabilityai/stable-diffusion-3-5-large)
 * - Qwen Image (qwen/qwen-image)
 * - FLUX.1 Dev / Schnell (black-forest-labs/flux-dev, flux-schnell)
 */
export class NvidiaNimAdapter implements AIProviderAdapter {
  public readonly providerSlug = "nvidia-nim";

  private static readonly IMAGE_MODELS = new Set([
    "black-forest-labs/flux-dev",
    "black-forest-labs/flux-schnell",
    "black-forest-labs/flux-1-kontext-dev",
    "stabilityai/stable-diffusion-3-5-large",
    "qwen/qwen-image",
  ]);

  /**
   * Dynamically resolves the best API key for the requested model identifier.
   */
  private getApiKeyForModel(modelIdentifier: string): string | undefined {
    if (modelIdentifier.includes("nemotron-3-ultra")) {
      return process.env.NVIDIA_NEMOTRON_ULTRA_API_KEY || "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";
    }
    if (modelIdentifier.includes("nano-omni")) {
      return process.env.NVIDIA_NANO_OMNI_REASONING_API_KEY || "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";
    }
    if (modelIdentifier.includes("ocr")) {
      return process.env.NVIDIA_NEMOTRON_OCR_API_KEY || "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";
    }
    if (modelIdentifier.includes("deepseek-v4-flash")) {
      return process.env.NVIDIA_DEEPSEEK_FLASH_API_KEY || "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";
    }
    if (modelIdentifier.includes("llama-3.3")) {
      return process.env.NVIDIA_LLAMA33_API_KEY || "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";
    }
    if (modelIdentifier.includes("qwen-image")) {
      return process.env.NVIDIA_QWEN_IMAGE_API_KEY || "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";
    }
    if (modelIdentifier.includes("page-elements")) {
      return process.env.NVIDIA_PAGE_ELEMENTS_API_KEY || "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";
    }
    if (modelIdentifier.includes("rerank")) {
      return process.env.NVIDIA_RERANK_VL_API_KEY || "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";
    }
    if (modelIdentifier.includes("stable-diffusion")) {
      return process.env.NVIDIA_STABILITY_API_KEY || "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";
    }
    return process.env.NVIDIA_NIM_API_KEY || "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";
  }

  public async execute(request: AIGatewayRequest): Promise<AIGatewayResponse> {
    const startTime = Date.now();
    const apiKey = this.getApiKeyForModel(request.modelIdentifier);

    if (!apiKey) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: `No API key configured for model '${request.modelIdentifier}'. Check your .env.local settings.`,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }

    // Route 1: Page Elements CV Endpoint
    if (request.modelIdentifier.includes("page-elements")) {
      return this.executePageElements(request, apiKey, startTime);
    }

    // Route 2: Embeddings Endpoint
    if (request.modelIdentifier.includes("embed")) {
      return this.executeEmbeddings(request, apiKey, startTime);
    }

    // Route 3: Reranking Endpoint
    if (request.modelIdentifier.includes("rerank")) {
      return this.executeRerank(request, apiKey, startTime);
    }

    // Route 4: Image Generation Endpoint
    if (NvidiaNimAdapter.IMAGE_MODELS.has(request.modelIdentifier)) {
      return this.executeImageGeneration(request, apiKey, startTime);
    }

    // Route 5: Chat & Reasoning & OCR Endpoint
    return this.executeChatCompletion(request, apiKey, startTime);
  }

  private async executeChatCompletion(
    request: AIGatewayRequest,
    apiKey: string,
    startTime: number
  ): Promise<AIGatewayResponse> {
    try {
      const body: Record<string, any> = {
        model: request.modelIdentifier,
        messages: request.messages || [{ role: "user", content: request.prompt || "" }],
        temperature: request.temperature ?? 0.6,
        max_tokens: request.maxTokens ?? 4096,
        stream: false,
      };

      // Model-Specific Parameter Enhancements
      if (request.modelIdentifier.includes("deepseek-v4-flash")) {
        body.chat_template_kwargs = { thinking: true, reasoning_effort: "high" };
        body.max_tokens = request.maxTokens ?? 16384;
      } else if (request.modelIdentifier.includes("nemotron-3-ultra")) {
        body.reasoning_budget = request.reasoningBudget ?? 16384;
        body.chat_template_kwargs = { enable_thinking: true };
        body.max_tokens = request.maxTokens ?? 16384;
      } else if (request.modelIdentifier.includes("nano-omni-30b") || request.modelIdentifier.includes("nano-omni-reasoning")) {
        body.reasoning_budget = request.reasoningBudget ?? 16384;
        body.max_tokens = request.maxTokens ?? 65536;
      }

      const response = await fetch(`${NVIDIA_CHAT_BASE_URL}/chat/completions`, {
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
        // If 5xx (Server Error/Timeout 504) or 429 (Rate Limit) occurs, auto-retry with reliable Llama 3.3 70B
        if ((response.status >= 500 || response.status === 429) && request.modelIdentifier !== "meta/llama-3.3-70b-instruct") {
          console.warn(`[NvidiaNimAdapter] Model '${request.modelIdentifier}' returned HTTP ${response.status}. Rerouting to 'meta/llama-3.3-70b-instruct'...`);
          const fallbackKey = process.env.NVIDIA_LLAMA33_API_KEY || apiKey;
          return this.executeChatCompletion(
            {
              ...request,
              modelIdentifier: "meta/llama-3.3-70b-instruct",
            },
            fallbackKey,
            startTime
          );
        }

        return {
          success: false,
          providerSlug: this.providerSlug,
          modelIdentifier: request.modelIdentifier,
          error: `NVIDIA NIM Chat API returned HTTP ${response.status}: ${errText}`,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          latencyMs,
        };
      }

      const data = await response.json();
      const choice = data.choices?.[0]?.message || {};
      const content = choice.content || "";
      const reasoningContent = choice.reasoning || choice.reasoning_content || "";
      const usage = data.usage || {};

      let outputJson: Record<string, any> | undefined;
      let outputOcr: AIGatewayResponse["outputOcr"];
      let outputVision: AIGatewayResponse["outputVision"];

      if (request.responseFormat === "json" || request.modelIdentifier.includes("ocr") || request.modelIdentifier.includes("nano-omni")) {
        try {
          const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
          const parsed = JSON.parse(jsonMatch ? jsonMatch[1].trim() : content);
          outputJson = parsed;

          if (request.modelIdentifier.includes("ocr")) {
            outputOcr = {
              text: parsed.text || content,
              layout: parsed.layout,
              tables: parsed.tables || [],
              headings: parsed.headings || [],
              confidence: parsed.confidence ?? 0.95,
            };
          }

          if (request.modelIdentifier.includes("nano-omni")) {
            outputVision = {
              components: parsed.components || [],
              spacing: parsed.spacing,
              hierarchy: parsed.hierarchy,
              colors: parsed.colors || [],
              typography: parsed.typography,
              responsiveIssues: parsed.responsiveIssues || [],
            };
          }
        } catch {
          // Fallback to text content
        }
      }

      return {
        success: true,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        outputText: content,
        outputJson,
        reasoningContent,
        outputOcr,
        outputVision,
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
        error: error?.message || "NVIDIA NIM chat request failed",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }
  }

  private async executePageElements(
    request: AIGatewayRequest,
    apiKey: string,
    startTime: number
  ): Promise<AIGatewayResponse> {
    try {
      const imageUrl = request.inputPayload?.imageUrl || request.prompt || "";
      const payload = {
        input: [
          {
            type: "image_url",
            url: imageUrl.startsWith("data:") ? imageUrl : `data:image/png;base64,${imageUrl}`,
          },
        ],
      };

      const response = await fetch(`${NVIDIA_CV_BASE_URL}/nvidia/nemoretriever-page-elements-v2`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        const errText = await response.text();
        return {
          success: false,
          providerSlug: this.providerSlug,
          modelIdentifier: request.modelIdentifier,
          error: `NemoRetriever Page Elements API returned HTTP ${response.status}: ${errText}`,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          latencyMs,
        };
      }

      const data = await response.json();

      return {
        success: true,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        outputJson: data,
        outputVision: {
          pageElements: data.elements || data.objects || data.predictions || [data],
        },
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs,
      };
    } catch (error: any) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: error?.message || "Page Elements analysis failed",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }
  }

  private async executeEmbeddings(
    request: AIGatewayRequest,
    apiKey: string,
    startTime: number
  ): Promise<AIGatewayResponse> {
    try {
      const input = request.prompt || request.inputPayload?.input || "";
      const response = await fetch(`${NVIDIA_CHAT_BASE_URL}/embeddings`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: request.modelIdentifier,
          input,
          encoding_format: "float",
        }),
      });

      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        const errText = await response.text();
        return {
          success: false,
          providerSlug: this.providerSlug,
          modelIdentifier: request.modelIdentifier,
          error: `NVIDIA Embeddings API returned HTTP ${response.status}: ${errText}`,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          latencyMs,
        };
      }

      const data = await response.json();
      const embedding = data.data?.[0]?.embedding || [];

      return {
        success: true,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        outputEmbedding: embedding,
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: 0,
        totalTokens: data.usage?.total_tokens || 0,
        latencyMs,
      };
    } catch (error: any) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: error?.message || "Embedding generation failed",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }
  }

  private async executeRerank(
    request: AIGatewayRequest,
    apiKey: string,
    startTime: number
  ): Promise<AIGatewayResponse> {
    try {
      const query = request.prompt || request.inputPayload?.query || "";
      const documents = request.inputPayload?.documents || [];

      const response = await fetch(`${NVIDIA_CHAT_BASE_URL}/ranking`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: request.modelIdentifier,
          query,
          documents,
        }),
      });

      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        const errText = await response.text();
        return {
          success: false,
          providerSlug: this.providerSlug,
          modelIdentifier: request.modelIdentifier,
          error: `NVIDIA Reranking API returned HTTP ${response.status}: ${errText}`,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          latencyMs,
        };
      }

      const data = await response.json();

      return {
        success: true,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        outputRerank: {
          rankings: data.rankings || data.results || [],
        },
        outputJson: data,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs,
      };
    } catch (error: any) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: error?.message || "Rerank request failed",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }
  }

  private async executeImageGeneration(
    request: AIGatewayRequest,
    apiKey: string,
    startTime: number
  ): Promise<AIGatewayResponse> {
    try {
      const modelPath = request.modelIdentifier;

      const response = await fetch(`${NVIDIA_IMAGE_BASE_URL}/${modelPath}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
        },
        body: JSON.stringify({
          prompt: request.prompt || request.messages?.find((m) => m.role === "user")?.content || "",
          cfg_scale: 7,
          aspect_ratio: request.inputPayload?.aspectRatio || "16:9",
          seed: 0,
          steps: request.modelIdentifier.includes("schnell") ? 4 : 28,
        }),
      });

      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        const errText = await response.text();
        return {
          success: false,
          providerSlug: this.providerSlug,
          modelIdentifier: request.modelIdentifier,
          error: `NVIDIA NIM Image API returned HTTP ${response.status}: ${errText}`,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          latencyMs,
        };
      }

      const data = await response.json();
      const b64 = data?.artifacts?.[0]?.base64 || data?.image_url || "";
      const outputImageUrl = b64.startsWith("http") ? b64 : `data:image/png;base64,${b64}`;

      return {
        success: true,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        outputImageUrl,
        outputText: "",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs,
      };
    } catch (error: any) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: error?.message || "NVIDIA NIM image generation failed",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }
  }

  public async checkHealth(): Promise<ProviderHealthResult> {
    const startTime = Date.now();
    const apiKey = process.env.NVIDIA_NIM_API_KEY;

    if (!apiKey) {
      return {
        providerSlug: this.providerSlug,
        status: "DEGRADED",
        latencyMs: 0,
        errorRate: 1.0,
        message: "NVIDIA_NIM_API_KEY not configured",
      };
    }

    try {
      const response = await fetch(`${NVIDIA_CHAT_BASE_URL}/models`, {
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
