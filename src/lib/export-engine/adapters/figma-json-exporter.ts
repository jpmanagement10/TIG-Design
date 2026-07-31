import { ExporterAdapter, ExportRequest, ExportResult, ExportFileItem } from "../types";

export class FigmaJsonExporter implements ExporterAdapter {
  readonly format = "figma-json";

  export(request: ExportRequest): ExportResult {
    const startTime = Date.now();
    const objects = request.canvasJson.objects || [];
    const pageTitle = request.options?.pageTitle || "Tig Design OS Canvas";

    const figmaDocument = {
      name: `${pageTitle} (Figma Export)`,
      role: "document",
      version: "1.0.0",
      children: [
        {
          id: "0:1",
          name: "Page 1",
          type: "PAGE",
          children: [
            {
              id: "1:1",
              name: "Landing Page Frame",
              type: "FRAME",
              x: 0,
              y: 0,
              width: request.canvasJson.width || 1440,
              height: request.canvasJson.height || 1800,
              backgroundColor: { r: 1, g: 1, b: 1, a: 1 },
              layoutMode: "VERTICAL",
              itemSpacing: 64,
              paddingLeft: 80,
              paddingRight: 80,
              paddingTop: 80,
              paddingBottom: 80,
              children: objects.map((obj: any, idx: number) => {
                const nodeId = `2:${idx + 10}`;
                const name = obj.sectionTitle || obj.name || `Node ${idx + 1}`;
                const left = obj.left || 0;
                const top = obj.top || 0;
                const width = obj.width || 400;
                const height = obj.height || 100;

                if (obj.type === "textbox" || obj.type === "i-text") {
                  return {
                    id: nodeId,
                    name: `Text: ${obj.text?.slice(0, 20)}`,
                    type: "TEXT",
                    x: left,
                    y: top,
                    width,
                    height,
                    characters: obj.text || "",
                    style: {
                      fontFamily: obj.fontFamily || "Inter",
                      fontSize: obj.fontSize || 18,
                      fontWeight: obj.fontWeight || 400,
                      fill: obj.fill || "#0f172a",
                    },
                  };
                }

                if (obj.isSectionGroup === true || obj.sectionId) {
                  return {
                    id: nodeId,
                    name: `Section Frame: ${name}`,
                    type: "FRAME",
                    x: left,
                    y: top,
                    width: width || 1440,
                    height: height || 500,
                    layoutMode: "VERTICAL",
                    itemSpacing: 24,
                    primaryAxisAlignItems: "CENTER",
                    counterAxisAlignItems: "CENTER",
                    fills: [
                      {
                        type: "SOLID",
                        color: { r: 0.98, g: 0.99, b: 1.0, a: 1 },
                      },
                    ],
                    children: Array.isArray(obj._objects)
                      ? obj._objects.map((child: any, cIdx: number) => ({
                          id: `${nodeId}:${cIdx}`,
                          name: `Child ${child.type}`,
                          type: child.type === "textbox" ? "TEXT" : "RECTANGLE",
                          characters: child.text || undefined,
                          width: child.width || 200,
                          height: child.height || 50,
                        }))
                      : [],
                  };
                }

                return {
                  id: nodeId,
                  name: `Vector ${obj.type}`,
                  type: "RECTANGLE",
                  x: left,
                  y: top,
                  width,
                  height,
                  cornerRadius: obj.rx || 0,
                  fills: [
                    {
                      type: "SOLID",
                      color: { r: 0.23, g: 0.51, b: 0.96, a: 1 },
                    },
                  ],
                };
              }),
            },
          ],
        },
      ],
    };

    const jsonString = JSON.stringify(figmaDocument, null, 2);

    return {
      format: "figma-json",
      filename: `${request.projectId}-figma.json`,
      mimeType: "application/json",
      content: jsonString,
      files: [{ path: "figma-document.json", content: jsonString, language: "json" }],
      wcagCompliant: true,
      metadata: {
        componentCount: objects.length,
        tokensUsed: 0,
        generationTimeMs: Date.now() - startTime,
      },
    };
  }
}
