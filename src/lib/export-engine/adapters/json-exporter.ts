import { ExporterAdapter, ExportRequest, ExportResult } from "../types";

export class JsonExporter implements ExporterAdapter {
  readonly format = "json";

  export(request: ExportRequest): ExportResult {
    const startTime = Date.now();
    const jsonString = JSON.stringify(request.canvasJson, null, request.options?.minify ? 0 : 2);

    return {
      format: "json",
      filename: `${request.projectId}-canvas.json`,
      mimeType: "application/json",
      content: jsonString,
      files: [{ path: "project.json", content: jsonString, language: "json" }],
      wcagCompliant: true,
      metadata: {
        componentCount: request.canvasJson.objects?.length || 0,
        tokensUsed: 0,
        generationTimeMs: Date.now() - startTime,
      },
    };
  }
}
