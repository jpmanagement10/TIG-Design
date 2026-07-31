import { AIGatewayService } from "../gateway/ai-gateway";
import { ModelRoutingEngine } from "../routing/model-router";

export interface VisionAnalysisResult {
  components: Array<{ type: string; label: string; bounds?: any }>;
  spacing?: { padding: string; gap: string };
  hierarchy?: { headerSize: string; bodySize: string };
  colors: string[];
  typography?: { primaryFont: string; scale: string };
  responsiveIssues: string[];
  pageElements?: any[];
  rawResponse?: any;
}

/**
 * VisionPipeline — Analyzes screenshots, wireframes, and page layouts using Nemotron Nano Omni.
 */
export class VisionPipeline {
  /**
   * Analyzes a webpage or UI screenshot for components, spacing, hierarchy, colors, typography, and responsive issues.
   */
  public static async analyzeImage(
    imageUrlBase64OrUrl: string,
    mode: "SCREENSHOT" | "WIREFRAME" | "PAGE_ELEMENTS" = "SCREENSHOT"
  ): Promise<VisionAnalysisResult> {
    let taskCode = "SCREENSHOT_ANALYSIS";
    if (mode === "WIREFRAME") taskCode = "WIREFRAME_ANALYSIS";
    if (mode === "PAGE_ELEMENTS") taskCode = "PAGE_ELEMENT_DETECTION";

    const route = await ModelRoutingEngine.resolveRoute(taskCode);

    const prompt = `Analyze this UI image in detail. Extract and return structured JSON containing:
1. "components": list of UI components (buttons, cards, navbars, inputs)
2. "spacing": padding and margin patterns
3. "hierarchy": visual hierarchy assessment
4. "colors": array of hex/hsl color codes
5. "typography": font style and scale
6. "responsiveIssues": list of potential responsive layout issues`;

    const response = await AIGatewayService.execute(
      {
        ...route.primaryRequest,
        prompt,
        messages: [
          {
            role: "user",
            content: `${prompt}\n\nImage Payload: ${imageUrlBase64OrUrl.substring(0, 100)}...`,
          },
        ],
        inputPayload: {
          imageUrl: imageUrlBase64OrUrl,
        },
      },
      route.fallbackRequest
        ? {
            ...route.fallbackRequest,
            prompt,
          }
        : undefined
    );

    if (response.outputVision) {
      return {
        components: response.outputVision.components || [],
        spacing: response.outputVision.spacing,
        hierarchy: response.outputVision.hierarchy,
        colors: response.outputVision.colors || [],
        typography: response.outputVision.typography,
        responsiveIssues: response.outputVision.responsiveIssues || [],
        pageElements: response.outputVision.pageElements,
        rawResponse: response.outputJson,
      };
    }

    const jsonObj = (Array.isArray(response.outputJson) ? {} : response.outputJson) as Record<string, any> | undefined;

    return {
      components: jsonObj?.components || [],
      spacing: jsonObj?.spacing,
      hierarchy: jsonObj?.hierarchy,
      colors: jsonObj?.colors || [],
      typography: jsonObj?.typography,
      responsiveIssues: jsonObj?.responsiveIssues || [],
      pageElements: jsonObj?.pageElements || jsonObj?.elements,
      rawResponse: response.outputJson,
    };
  }
}
