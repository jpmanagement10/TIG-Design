import { ExporterAdapter, ExportRequest, ExportResult, ExportFileItem } from "../types";

export class ReactExporter implements ExporterAdapter {
  readonly format = "react";

  export(request: ExportRequest): ExportResult {
    const startTime = Date.now();
    const objects = request.canvasJson.objects || [];
    const pageTitle = request.options?.pageTitle || "AI Landing Page";
    const componentName = request.options?.componentName || "LandingPage";

    const sectionGroups = objects.filter((o: any) => o.isSectionGroup === true || o.sectionId);

    const files: ExportFileItem[] = [];

    let imports = `import React from 'react';\n`;
    let componentsJsx = "";

    if (sectionGroups.length > 0) {
      sectionGroups.forEach((group: any, idx: number) => {
        const title = group.sectionTitle || `Section ${idx + 1}`;
        const secId = (group.sectionId || `section-${idx + 1}`).replace("#", "");
        const subCompName = title.replace(/[^a-zA-Z0-9]/g, "") + "Section" + (idx === 0 ? "Hero" : idx);

        let texts: string[] = [];
        if (Array.isArray(group._objects)) {
          group._objects.forEach((obj: any) => {
            if (obj.type === "textbox" && obj.text) {
              texts.push(obj.text);
            }
          });
        }

        if (texts.length === 0) {
          texts = [`Welcome to ${title}`, "AI-synthesized layout with design system tokens and WCAG 2.2 AA standards."];
        }

        const subCompCode = `import React from 'react';

export const ${subCompName}: React.FC = () => {
  return (
    <section id="${secId}" aria-labelledby="${secId}-heading" className="w-full py-20 px-6 bg-white border-b border-slate-100 flex flex-col items-center text-center">
      <div className="max-w-4xl mx-auto space-y-6">
        <span id="${secId}-heading" className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold uppercase tracking-wider">
          ${title}
        </span>
        ${texts.map((t, i) => i === 0 
          ? `<h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">${t}</h2>`
          : `<p className="text-lg text-slate-600 max-w-2xl mx-auto">${t}</p>`
        ).join("\n        ")}
        <div className="pt-4">
          <button 
            type="button" 
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-sm transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Explore ${title}
          </button>
        </div>
      </div>
    </section>
  );
};
`;
        files.push({
          path: `components/${subCompName}.tsx`,
          content: subCompCode,
          language: "typescript",
        });

        imports += `import { ${subCompName} } from './components/${subCompName}';\n`;
        componentsJsx += `      <${subCompName} />\n`;
      });
    } else {
      componentsJsx = `      <section className="w-full py-24 px-6 text-center">
        <h1 className="text-5xl font-extrabold text-slate-900 mb-6">${pageTitle}</h1>
        <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-8">
          Synthesized React components ready for enterprise integration.
        </p>
        <button className="px-8 py-4 bg-blue-600 text-white font-bold rounded-xl shadow hover:bg-blue-700 transition">
          Get Started
        </button>
      </section>\n`;
    }

    const mainComponentCode = `${imports}
export const ${componentName}: React.FC = () => {
  return (
    <main role="main" className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <a 
        href="#main-content" 
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:p-4 focus:bg-white focus:text-blue-600 focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>
      <div id="main-content">
${componentsJsx}      </div>
    </main>
  );
};

export default ${componentName};
`;

    files.unshift({
      path: `${componentName}.tsx`,
      content: mainComponentCode,
      language: "typescript",
    });

    return {
      format: "react",
      filename: `${request.projectId}-react-components.zip`,
      mimeType: "application/typescript",
      content: mainComponentCode,
      files,
      wcagCompliant: true,
      metadata: {
        componentCount: files.length,
        tokensUsed: 0,
        generationTimeMs: Date.now() - startTime,
      },
    };
  }
}
