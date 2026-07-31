import { ExporterAdapter, ExportRequest, ExportResult, ExportFileItem } from "../types";

export class NextJsExporter implements ExporterAdapter {
  readonly format = "nextjs";

  export(request: ExportRequest): ExportResult {
    const startTime = Date.now();
    const objects = request.canvasJson.objects || [];
    const pageTitle = request.options?.pageTitle || "AI Next.js Enterprise App";
    const seoDescription = request.options?.seoDescription || "Built with Next.js App Router and Tig Design OS AI Engine";

    const sectionGroups = objects.filter((o: any) => o.isSectionGroup === true || o.sectionId);
    const files: ExportFileItem[] = [];

    // 1. package.json
    const packageJson = {
      name: `${request.projectId}-nextjs-app`,
      version: "0.1.0",
      private: true,
      scripts: {
        dev: "next dev",
        build: "next build",
        start: "next start",
        lint: "next lint",
      },
      dependencies: {
        next: "15.0.0",
        react: "^19.0.0",
        "react-dom": "^19.0.0",
        "lucide-react": "^0.400.0",
        clsx: "^2.1.1",
        "tailwind-merge": "^2.3.0",
      },
      devDependencies: {
        "@types/node": "^20",
        "@types/react": "^19",
        "@types/react-dom": "^19",
        postcss: "^8",
        tailwindcss: "^3.4.1",
        typescript: "^5",
      },
    };

    files.push({
      path: "package.json",
      content: JSON.stringify(packageJson, null, 2),
      language: "json",
    });

    // 2. tailwind.config.ts
    const tailwindConfig = `import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          900: '#1e3a8a',
        },
      },
    },
  },
  plugins: [],
};
export default config;
`;

    files.push({
      path: "tailwind.config.ts",
      content: tailwindConfig,
      language: "typescript",
    });

    // 3. app/layout.tsx
    const layoutTsx = `import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "${pageTitle}",
  description: "${seoDescription}",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <a 
          href="#main-content" 
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:p-4 focus:bg-white focus:text-blue-600 focus:font-bold focus:shadow-lg"
        >
          Skip to main content
        </a>
        <div id="main-content">
          {children}
        </div>
      </body>
    </html>
  );
}
`;

    files.push({
      path: "src/app/layout.tsx",
      content: layoutTsx,
      language: "typescript",
    });

    // 4. app/globals.css
    const globalsCss = `@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    @apply bg-slate-50 text-slate-900 antialiased selection:bg-blue-600 selection:text-white;
  }
}
`;

    files.push({
      path: "src/app/globals.css",
      content: globalsCss,
      language: "css",
    });

    // 5. Section subcomponents & page.tsx
    let imports = "";
    let sectionsJsx = "";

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
          texts = [`${title}`, "High-converting section synthesized for Next.js App Router."];
        }

        const compTsx = `import React from 'react';

export const ${subCompName}: React.FC = () => {
  return (
    <section id="${secId}" aria-labelledby="${secId}-heading" className="w-full py-24 px-6 sm:px-12 bg-white border-b border-slate-100 flex flex-col items-center text-center">
      <div className="max-w-5xl mx-auto space-y-6">
        <span id="${secId}-heading" className="px-3.5 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold uppercase tracking-wider">
          ${title}
        </span>
        ${texts.map((t, i) => i === 0
          ? `<h2 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">${t}</h2>`
          : `<p className="text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto">${t}</p>`
        ).join("\n        ")}
        <div className="pt-6">
          <button type="button" className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
            Explore ${title}
          </button>
        </div>
      </div>
    </section>
  );
};
`;
        files.push({
          path: `src/components/${subCompName}.tsx`,
          content: compTsx,
          language: "typescript",
        });

        imports += `import { ${subCompName} } from "@/components/${subCompName}";\n`;
        sectionsJsx += `      <${subCompName} />\n`;
      });
    } else {
      sectionsJsx = `      <section className="w-full min-h-screen flex flex-col items-center justify-center text-center px-6">
        <h1 className="text-5xl font-extrabold text-slate-900 mb-6">${pageTitle}</h1>
        <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-8">${seoDescription}</p>
      </section>\n`;
    }

    const pageTsx = `${imports}
export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col">
${sectionsJsx}    </main>
  );
}
`;

    files.push({
      path: "src/app/page.tsx",
      content: pageTsx,
      language: "typescript",
    });

    return {
      format: "nextjs",
      filename: `${request.projectId}-nextjs-app.zip`,
      mimeType: "application/typescript",
      content: pageTsx,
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
