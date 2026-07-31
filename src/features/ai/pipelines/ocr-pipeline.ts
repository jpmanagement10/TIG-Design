import { AIGatewayService } from "../gateway/ai-gateway";
import { ModelRoutingEngine } from "../routing/model-router";

export interface OCRResult {
  extractedText: string;
  layout?: any;
  tables: any[];
  headings: any[];
  images?: any[];
  confidenceScore: number;
}

/**
 * OCRPipeline — Document & text extraction pipeline powered by Nemotron OCR v2.
 */
export class OCRPipeline {
  /**
   * Processes PDFs, screenshots, mockups, or scanned documents.
   */
  public static async processDocument(
    documentDataUriOrUrl: string,
    fileType: "pdf" | "image" | "scanned" = "image"
  ): Promise<OCRResult> {
    const route = await ModelRoutingEngine.resolveRoute("PDF_ANALYSIS");

    const prompt = `Extract all text, document layout bounds, headings, and data tables from this ${fileType} document. Return structured JSON with "text", "layout", "tables", "headings", and "confidence".`;

    const response = await AIGatewayService.execute(
      {
        ...route.primaryRequest,
        prompt,
        messages: [
          {
            role: "user",
            content: `${prompt}\n\nDocument Payload: ${documentDataUriOrUrl.substring(0, 100)}...`,
          },
        ],
        inputPayload: {
          documentUrl: documentDataUriOrUrl,
          fileType,
        },
      },
      route.fallbackRequest
        ? {
            ...route.fallbackRequest,
            prompt,
          }
        : undefined
    );

    if (response.outputOcr) {
      return {
        extractedText: response.outputOcr.text,
        layout: response.outputOcr.layout,
        tables: response.outputOcr.tables || [],
        headings: response.outputOcr.headings || [],
        images: response.outputOcr.images,
        confidenceScore: response.outputOcr.confidence ?? 0.95,
      };
    }

    const jsonObj = (Array.isArray(response.outputJson) ? {} : response.outputJson) as Record<string, any> | undefined;

    return {
      extractedText: response.outputText || jsonObj?.text || "",
      layout: jsonObj?.layout,
      tables: jsonObj?.tables || [],
      headings: jsonObj?.headings || [],
      confidenceScore: jsonObj?.confidence ?? 0.9,
    };
  }
}
