import { ExporterAdapter, ExportRequest, ExportResult, ExportFileItem } from "../types";

export class VanillaHtmlExporter implements ExporterAdapter {
  readonly format = "html-vanilla";

  export(request: ExportRequest): ExportResult {
    const startTime = Date.now();
    const objects = request.canvasJson.objects || [];
    const pageTitle = request.options?.pageTitle || "AI Landing Page";
    const seoDescription = request.options?.seoDescription || "Synthesized using Tig Design OS AI Operating System";

    const sectionGroups = objects.filter((o: any) => o.isSectionGroup === true || o.sectionId);

    const cssContent = `/* Tig Design OS Vanilla CSS Export */
:root {
  --color-primary: #2563eb;
  --color-primary-hover: #1d4ed8;
  --color-text: #0f172a;
  --color-muted: #64748b;
  --color-bg: #ffffff;
  --color-bg-alt: #f8fafc;
  --color-border: #e2e8f0;
  --font-family: 'Inter', system-ui, -apple-system, sans-serif;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: var(--font-family);
  background-color: var(--color-bg);
  color: var(--color-text);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

.skip-link {
  position: absolute;
  top: -40px;
  left: 0;
  background: var(--color-primary);
  color: white;
  padding: 8px;
  z-index: 100;
}

.skip-link:focus {
  top: 0;
}

.section {
  padding: 80px 24px;
  border-bottom: 1px solid var(--color-border);
  text-align: center;
}

.section-alt {
  background-color: var(--color-bg-alt);
}

.container {
  max-width: 1100px;
  margin: 0 auto;
}

.badge {
  display: inline-block;
  padding: 4px 12px;
  background-color: #eff6ff;
  color: var(--color-primary);
  border-radius: 9999px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 16px;
}

h1, h2 {
  font-size: 42px;
  font-weight: 800;
  margin-bottom: 16px;
  letter-spacing: -0.5px;
}

p {
  font-size: 18px;
  color: var(--color-muted);
  max-width: 700px;
  margin: 0 auto 32px auto;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 14px 28px;
  background-color: var(--color-primary);
  color: white;
  font-weight: 600;
  border-radius: 12px;
  text-decoration: none;
  border: none;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn:hover {
  background-color: var(--color-primary-hover);
}

.btn:focus {
  outline: 3px solid var(--color-primary);
  outline-offset: 3px;
}
`;

    let htmlSections = "";
    if (sectionGroups.length > 0) {
      htmlSections = sectionGroups
        .map((group: any, idx: number) => {
          const title = group.sectionTitle || `Section ${idx + 1}`;
          const secId = (group.sectionId || `section-${idx + 1}`).replace("#", "");
          const isAlt = idx % 2 === 1;

          let paragraphs = "";
          if (Array.isArray(group._objects)) {
            group._objects.forEach((obj: any) => {
              if (obj.type === "textbox" && obj.text) {
                paragraphs += `\n      <p>${obj.text}</p>`;
              }
            });
          }

          if (!paragraphs.trim()) {
            paragraphs = `\n      <p>Conversion-focused section synthesized using AI layout rules and design tokens.</p>`;
          }

          return `
  <section id="${secId}" class="section ${isAlt ? "section-alt" : ""}" role="region" aria-labelledby="${secId}-title">
    <div class="container">
      <span class="badge">${title}</span>
      <h2 id="${secId}-title">${title}</h2>
      ${paragraphs}
      <div>
        <a href="#contact" class="btn">Learn More</a>
      </div>
    </div>
  </section>`;
        })
        .join("\n");
    } else {
      htmlSections = `
  <section class="section" role="region" aria-labelledby="main-title">
    <div class="container">
      <span class="badge">Welcome</span>
      <h1 id="main-title">${pageTitle}</h1>
      <p>${seoDescription}</p>
      <div>
        <a href="#" class="btn">Get Started Now</a>
      </div>
    </div>
  </section>`;
    }

    const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
  <meta name="description" content="${seoDescription}" />
  <link rel="stylesheet" href="styles.css" />
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
</head>
<body>
  <a href="#main-content" class="skip-link">Skip to main content</a>
  <main id="main-content">
${htmlSections}
  </main>
</body>
</html>`;

    const files: ExportFileItem[] = [
      { path: "index.html", content: indexHtml, language: "html" },
      { path: "styles.css", content: cssContent, language: "css" },
    ];

    return {
      format: "html-vanilla",
      filename: `${request.projectId}-vanilla.zip`,
      mimeType: "text/html",
      content: indexHtml,
      files,
      wcagCompliant: true,
      metadata: {
        componentCount: sectionGroups.length || 1,
        tokensUsed: 0,
        generationTimeMs: Date.now() - startTime,
      },
    };
  }
}
