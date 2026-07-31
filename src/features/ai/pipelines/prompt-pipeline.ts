import { AIGatewayService } from "../gateway/ai-gateway";
import { ModelRoutingEngine } from "../routing/model-router";

export interface ProcessedPrompt {
  originalPrompt: string;
  taskCode: string;
  extractedRequirements: string[];
  enhancedPrompt: string;
  negativePrompt?: string;
}

/**
 * PromptPipeline — Pre-processes user prompts before model execution.
 *
 * Stage 1: Requirement Extraction
 * Stage 2: Prompt Enhancement
 * Stage 3: Negative Prompt Generation
 * Stage 4: Task Classification & Routing
 */
export class PromptPipeline {
  public static async processPrompt(rawPrompt: string, defaultTaskCode = "REQUIREMENT_PLANNING"): Promise<ProcessedPrompt> {
    const trimmed = rawPrompt.trim();

    // 1. Task Classification (rule-based & keyword heuristic)
    let taskCode = defaultTaskCode;
    const lower = trimmed.toLowerCase();

    if (lower.includes("ocr") || lower.includes("pdf") || lower.includes("extract text")) {
      taskCode = "PDF_ANALYSIS";
    } else if (lower.includes("wireframe") || lower.includes("layout reasoning")) {
      taskCode = "WIREFRAME_ANALYSIS";
    } else if (lower.includes("screenshot") || lower.includes("webpage analysis")) {
      taskCode = "SCREENSHOT_ANALYSIS";
    } else if (lower.includes("page element") || lower.includes("component detection")) {
      taskCode = "PAGE_ELEMENT_DETECTION";
    } else if (lower.includes("embed") || lower.includes("semantic search")) {
      taskCode = "SEMANTIC_SEARCH";
    } else if (lower.includes("react") || lower.includes("tailwind") || lower.includes("component")) {
      taskCode = "REACT_COMPONENT_GENERATION";
    } else if (lower.includes("complex ui") || lower.includes("refactor")) {
      taskCode = "COMPLEX_UI_GENERATION";
    } else if (lower.includes("illustration") || lower.includes("vector art") || lower.includes("icon")) {
      taskCode = "ILLUSTRATIONS";
    } else if (lower.includes("image") || lower.includes("banner") || lower.includes("poster") || lower.includes("hero")) {
      taskCode = "IMAGE_GENERATION";
    } else if (lower.includes("copy") || lower.includes("seo") || lower.includes("headline")) {
      taskCode = "COPYWRITING";
    }

    // 2. Requirement Extraction
    const requirements = trimmed
      .split(/\.|\n/)
      .map((s) => s.trim())
      .filter((s) => s.length > 5);

    // 3. Prompt Enhancement
    const enhancedPrompt = `${trimmed}\n\n[System Directive]: Ensure clean, modern UI/UX principles, modern HSL color harmony, accessibility (WCAG AA), and responsive mobile-first typography.`;

    // 4. Negative Prompt Generation (for visual / image tasks)
    const negativePrompt = "blurry, low quality, distorted text, ugly colors, cluttered layout, broken vector lines, watermark, bad contrast";

    return {
      originalPrompt: rawPrompt,
      taskCode,
      extractedRequirements: requirements.length > 0 ? requirements : [trimmed],
      enhancedPrompt,
      negativePrompt,
    };
  }

  /**
   * Executes the prompt through the classified model route.
   */
  public static async executeProcessedPrompt(processed: ProcessedPrompt) {
    const route = await ModelRoutingEngine.resolveRoute(processed.taskCode);

    return AIGatewayService.execute(
      {
        ...route.primaryRequest,
        prompt: processed.enhancedPrompt,
        inputPayload: {
          negativePrompt: processed.negativePrompt,
          requirements: processed.extractedRequirements,
        },
      },
      route.fallbackRequest ? {
        ...route.fallbackRequest,
        prompt: processed.enhancedPrompt,
      } : undefined
    );
  }
}
