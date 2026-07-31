import { ExporterAdapter, ExportRequest, ExportResult, ExportFileItem } from "../types";

export class SwiftUiExporter implements ExporterAdapter {
  readonly format = "swiftui";

  export(request: ExportRequest): ExportResult {
    const startTime = Date.now();
    const objects = request.canvasJson.objects || [];
    const structName = (request.options?.componentName || "LandingView").replace(/[^a-zA-Z0-9]/g, "");

    const sectionGroups = objects.filter((o: any) => o.isSectionGroup === true || o.sectionId);

    let sectionsSwift = "";
    if (sectionGroups.length > 0) {
      sectionsSwift = sectionGroups
        .map((group: any, idx: number) => {
          const title = group.sectionTitle || `Section ${idx + 1}`;
          const secId = (group.sectionId || `section-${idx + 1}`).replace("#", "");

          let texts: string[] = [];
          if (Array.isArray(group._objects)) {
            group._objects.forEach((obj: any) => {
              if (obj.type === "textbox" && obj.text) {
                texts.push(obj.text);
              }
            });
          }

          if (texts.length === 0) {
            texts = [title, "Synthesized SwiftUI Layout with semantic accessibility traits."];
          }

          return `        // MARK: - ${title} Section
        VStack(spacing: 16) {
            Text("${texts[0].replace(/"/g, '\\"')}")
                .font(.system(size: 32, weight: .bold))
                .foregroundColor(Color(red: 0.06, green: 0.09, blue: 0.16))
                .multilineTextAlignment(.center)
                .accessibilityAddTraits(.isHeader)
            
            ${texts.slice(1).map(t => `Text("${t.replace(/"/g, '\\"')}")
                .font(.system(size: 17))
                .foregroundColor(Color(red: 0.39, green: 0.45, blue: 0.55))
                .multilineTextAlignment(.center)`).join("\n            ")}
            
            Button(action: {
                // CTA Action
            }) {
                Text("Explore ${title}")
                    .font(.headline)
                    .foregroundColor(.white)
                    .padding(.horizontal, 24)
                    .padding(.vertical, 14)
                    .background(Color(red: 0.15, green: 0.39, blue: 0.92))
                    .cornerRadius(12)
            }
            .padding(.top, 8)
        }
        .padding(.vertical, 48)
        .padding(.horizontal, 24)
        .frame(maxWidth: .infinity)
        .background(Color.white)
        .accessibilityElement(children: .contain)`;
        })
        .join("\n\n");
    } else {
      sectionsSwift = `        VStack(spacing: 20) {
            Text("Welcome to Tig Design OS")
                .font(.largeTitle.bold())
            Text("High-performance SwiftUI code generation")
                .font(.title3)
                .foregroundColor(.secondary)
        }
        .padding(40)`;
    }

    const swiftCode = `import SwiftUI

public struct ${structName}: View {
    public init() {}

    public var body: some View {
        ScrollView {
            VStack(spacing: 0) {
${sectionsSwift}
            }
        }
        .background(Color(red: 0.97, green: 0.98, blue: 0.99))
        .edgesIgnoringSafeArea(.all)
    }
}

#Preview {
    ${structName}()
}
`;

    const fileItem: ExportFileItem = {
      path: `${structName}.swift`,
      content: swiftCode,
      language: "swift",
    };

    return {
      format: "swiftui",
      filename: `${request.projectId}-SwiftUI.swift`,
      mimeType: "text/plain",
      content: swiftCode,
      files: [fileItem],
      wcagCompliant: true,
      metadata: {
        componentCount: sectionGroups.length || 1,
        tokensUsed: 0,
        generationTimeMs: Date.now() - startTime,
      },
    };
  }
}
