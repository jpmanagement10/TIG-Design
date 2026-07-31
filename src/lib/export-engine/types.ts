export type ExportFormat = 
  | "png"
  | "svg"
  | "jpg"
  | "json"
  | "figma-json"
  | "html-tailwind"
  | "html-vanilla"
  | "react"
  | "nextjs"
  | "swiftui";

export interface ExportRequest {
  projectId: string;
  pageId?: string;
  format: ExportFormat;
  canvasJson: {
    objects?: Array<any>;
    width?: number;
    height?: number;
    background?: string;
    [key: string]: any;
  };
  options?: {
    quality?: number;
    includeTailwind?: boolean;
    componentName?: string;
    minify?: boolean;
    wcagAA?: boolean;
    pageTitle?: string;
    seoDescription?: string;
  };
  workspaceId?: string | null;
  userId?: string | null;
}

export interface ExportFileItem {
  path: string;
  content: string;
  language: "typescript" | "javascript" | "html" | "css" | "json" | "swift" | "text";
}

export interface ExportResult {
  format: ExportFormat;
  filename: string;
  mimeType: string;
  content: string; // Primary code string or data URL
  files?: ExportFileItem[]; // For multi-file structures (Next.js, React, Vanilla, SwiftUI)
  wcagCompliant: boolean;
  metadata?: {
    componentCount: number;
    tokensUsed: number;
    generationTimeMs: number;
    wcagAuditNotes?: string[];
  };
}

export interface ExporterAdapter {
  readonly format: ExportFormat;
  export(request: ExportRequest): Promise<ExportResult> | ExportResult;
}
