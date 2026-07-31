import { AIProviderAdapter, AIGatewayRequest, AIGatewayResponse, ProviderHealthResult } from "../types";
import { replicate } from "@/lib/replicate";

export class ReplicateAdapter implements AIProviderAdapter {
  public readonly providerSlug = "replicate";

  public async execute(request: AIGatewayRequest): Promise<AIGatewayResponse> {
    const startTime = Date.now();
    const token = process.env.REPLICATE_API_TOKEN;

    if (!token) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: "REPLICATE_API_TOKEN environment variable is not configured",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }

    try {
      if (request.modelIdentifier.includes("rembg") || request.inputPayload?.image) {
        // Background removal task
        const input = { image: request.inputPayload?.image || request.prompt };
        const output: unknown = await replicate.run(
          "cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003",
          { input }
        );

        return {
          success: true,
          providerSlug: this.providerSlug,
          modelIdentifier: request.modelIdentifier,
          outputImageUrl: output as string,
          outputText: output as string,
          promptTokens: 10,
          completionTokens: 100,
          totalTokens: 110,
          latencyMs: Date.now() - startTime,
        };
      }

      // Default: Image generation task
      const input = {
        cfg: 3.5,
        steps: 28,
        prompt: request.prompt || request.messages?.[0]?.content || "Modern professional digital artwork",
        aspect_ratio: "3:2",
        output_format: "webp",
        output_quality: 90,
        negative_prompt: "",
        prompt_strength: 0.85,
        ...request.inputPayload,
      };

      const output = await replicate.run("stability-ai/stable-diffusion-3", { input });
      const resArray = output as Array<string>;
      const imageUrl = Array.isArray(resArray) ? resArray[0] : ((output as unknown) as string);

      return {
        success: true,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        outputImageUrl: imageUrl,
        outputText: imageUrl,
        promptTokens: Math.ceil((request.prompt || "").length / 4) || 20,
        completionTokens: 150,
        totalTokens: 170,
        latencyMs: Date.now() - startTime,
      };
    } catch (error: any) {
      return {
        success: false,
        providerSlug: this.providerSlug,
        modelIdentifier: request.modelIdentifier,
        error: error?.message || "Replicate API execution failed",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startTime,
      };
    }
  }

  public async checkHealth(): Promise<ProviderHealthResult> {
    const startTime = Date.now();
    const token = process.env.REPLICATE_API_TOKEN;

    if (!token) {
      return {
        providerSlug: this.providerSlug,
        status: "DEGRADED",
        latencyMs: 0,
        errorRate: 1.0,
        message: "REPLICATE_API_TOKEN missing",
      };
    }

    try {
      const response = await fetch("https://api.replicate.com/v1/models/stability-ai/stable-diffusion-3", {
        headers: { Authorization: `Token ${token}` },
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
        message: error?.message || "Replicate unreachable",
      };
    }
  }
}
