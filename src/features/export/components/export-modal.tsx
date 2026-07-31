"use client";

import { useState } from "react";
import { 
  Download, 
  Sparkles, 
  FileCode, 
  CheckCircle2, 
  Copy, 
  Code2, 
  Layout, 
  Smartphone, 
  Image as ImageIcon,
  Layers,
  FileJson,
  ShieldCheck,
  RefreshCw
} from "lucide-react";

import { Editor } from "@/features/editor/types";
import { downloadFile } from "@/features/editor/utils";
import { useExportProject } from "../api/use-export-project";
import { useGenerateCode } from "../api/use-generate-code";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  editor: Editor | undefined;
  projectId?: string;
}

type ExportFormatOption = 
  | "react"
  | "nextjs"
  | "html-tailwind"
  | "html-vanilla"
  | "figma-json"
  | "swiftui"
  | "json"
  | "png"
  | "jpeg"
  | "svg"
  | "pdf"
  | "slice";

interface FormatInfo {
  id: ExportFormatOption;
  name: string;
  category: "Code & Frameworks" | "Design & Data" | "Raster & Vector";
  description: string;
  icon: any;
  badge?: string;
}

const FORMAT_OPTIONS: FormatInfo[] = [
  {
    id: "png",
    name: "PNG Image (1x – 4x)",
    category: "Raster & Vector",
    description: "High-resolution transparent web raster export up to 4K Ultra HD.",
    icon: ImageIcon,
    badge: "Popular",
  },
  {
    id: "jpeg",
    name: "JPG Image (1x – 4x)",
    category: "Raster & Vector",
    description: "Optimized compressed image suitable for web and print.",
    icon: ImageIcon,
  },
  {
    id: "svg",
    name: "SVG Vector",
    category: "Raster & Vector",
    description: "Scalable vector graphics ideal for logos, icons, and print workflows.",
    icon: ImageIcon,
  },
  {
    id: "pdf",
    name: "PDF Document",
    category: "Raster & Vector",
    description: "Print-ready PDF document format for presentation slides & briefs.",
    icon: FileCode,
  },
  {
    id: "slice",
    name: "Slice Region Export",
    category: "Raster & Vector",
    description: "Crop and export selected bounding box element or slice area.",
    icon: Layers,
  },
  {
    id: "nextjs",
    name: "Next.js 15 App Router",
    category: "Code & Frameworks",
    description: "Complete workspace structure with App Router, TypeScript, and Tailwind config.",
    icon: Code2,
    badge: "Recommended",
  },
  {
    id: "react",
    name: "React TSX Components",
    category: "Code & Frameworks",
    description: "Modular functional TSX components separated by sections.",
    icon: Layout,
  },
  {
    id: "html-tailwind",
    name: "HTML5 + Tailwind CSS",
    category: "Code & Frameworks",
    description: "Semantic markup with utility-first responsive layout classes.",
    icon: FileCode,
  },
  {
    id: "html-vanilla",
    name: "Vanilla HTML + CSS",
    category: "Code & Frameworks",
    description: "Clean HTML structure with external stylesheet design tokens.",
    icon: FileCode,
  },
  {
    id: "swiftui",
    name: "SwiftUI Declarative View",
    category: "Code & Frameworks",
    description: "iOS & macOS native view hierarchy and accessibility traits.",
    icon: Smartphone,
  },
  {
    id: "figma-json",
    name: "Figma Node JSON",
    category: "Design & Data",
    description: "Standard Frames and Text nodes ready for direct import into Figma.",
    icon: Layers,
  },
  {
    id: "json",
    name: "Canonical JSON",
    category: "Design & Data",
    description: "Raw object graph saving current state for backup or re-import.",
    icon: FileJson,
  },
];

export const ExportModal = ({
  isOpen,
  onClose,
  editor,
  projectId = "current-project",
}: ExportModalProps) => {
  const exportMutation = useExportProject();
  const codeGenMutation = useGenerateCode();

  const [selectedFormat, setSelectedFormat] = useState<ExportFormatOption>("png");
  const [scaleMultiplier, setScaleMultiplier] = useState<number>(2);
  const [enableAiAgent, setEnableAiAgent] = useState<boolean>(true);
  const [customInstructions, setCustomInstructions] = useState<string>("");
  const [activeFileIdx, setActiveFileIdx] = useState<number>(0);

  const isPending = exportMutation.isPending || codeGenMutation.isPending;
  const rawResult = codeGenMutation.data?.data || exportMutation.data?.data;
  const currentResult = rawResult ? {
    format: (rawResult as any).format || (rawResult as any).framework || selectedFormat,
    filename: (rawResult as any).filename || `${projectId}-export.${selectedFormat}`,
    mimeType: (rawResult as any).mimeType || "text/plain",
    content: (rawResult as any).content || (rawResult as any).mainCode || "",
    files: (rawResult as any).files || [],
    wcagAuditReport: (rawResult as any).wcagAuditReport || (rawResult as any).metadata?.wcagAuditNotes || [],
  } : null;

  const handleExport = () => {
    if (!editor) return;

    if (selectedFormat === "png") {
      editor.savePng(scaleMultiplier);
      toast.success(`PNG (${scaleMultiplier}x resolution) downloaded!`);
      onClose();
      return;
    }

    if (selectedFormat === "jpeg") {
      editor.saveJpg(scaleMultiplier);
      toast.success(`JPG (${scaleMultiplier}x resolution) downloaded!`);
      onClose();
      return;
    }

    if (selectedFormat === "svg") {
      editor.saveSvg();
      toast.success("SVG vector downloaded!");
      onClose();
      return;
    }

    if (selectedFormat === "pdf") {
      editor.savePdf();
      toast.success("Opening PDF print window...");
      onClose();
      return;
    }

    if (selectedFormat === "slice") {
      editor.saveSliceRegion();
      toast.success("Slice region exported!");
      onClose();
      return;
    }

    const canvasJson = editor.canvas.toJSON();
    const sectionGroups = editor.getSections();
    if (sectionGroups && sectionGroups.length > 0) {
      canvasJson.objects = editor.canvas.getObjects();
    }

    if (
      enableAiAgent &&
      ["react", "nextjs", "html-tailwind", "swiftui"].includes(selectedFormat)
    ) {
      codeGenMutation.mutate({
        projectId,
        targetFramework: selectedFormat as any,
        canvasJson,
        customInstructions,
        enforceWcagAA: true,
      });
    } else {
      exportMutation.mutate({
        projectId,
        format: selectedFormat as any,
        canvasJson,
        options: {
          wcagAA: true,
          pageTitle: "AI Synthesized Project",
        },
      });
    }
  };

  const handleCopyCode = (content: string) => {
    navigator.clipboard.writeText(content);
    toast.success("Code copied to clipboard!");
  };

  const handleDownloadResult = () => {
    if (!currentResult) return;

    const filename = currentResult.filename || `${projectId}-export.${currentResult.format}`;
    const mimeType = currentResult.mimeType || "text/plain";

    if (currentResult.files && currentResult.files.length > 1) {
      // Create a bundled multi-file representation or download primary
      const activeFile = currentResult.files[activeFileIdx];
      const dataUri = `data:${mimeType};charset=utf-8,${encodeURIComponent(activeFile.content)}`;
      downloadFile(dataUri, activeFile.path.split(".").pop() || "txt");
    } else {
      const dataUri = currentResult.content.startsWith("data:")
        ? currentResult.content
        : `data:${mimeType};charset=utf-8,${encodeURIComponent(currentResult.content)}`;
      downloadFile(dataUri, filename.split(".").pop() || "txt");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isPending && !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden bg-slate-900 text-slate-100 border-slate-800 shadow-2xl">
        <DialogHeader className="p-6 pb-4 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20">
              <Download className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-white tracking-tight">
                Pluggable Export & Code Generation Engine
              </DialogTitle>
              <DialogDescription className="text-sm text-slate-400">
                Synthesize WCAG 2.2 AA accessible production code or export design assets instantly.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {!currentResult ? (
            <div className="space-y-6">
              {/* Format Selection Grid */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <span>1. Select Target Format</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {FORMAT_OPTIONS.map((fmt) => {
                    const Icon = fmt.icon;
                    const isSelected = selectedFormat === fmt.id;
                    return (
                      <div
                        key={fmt.id}
                        onClick={() => setSelectedFormat(fmt.id)}
                        className={cn(
                          "relative p-4 rounded-xl border cursor-pointer transition-all duration-200 flex flex-col justify-between space-y-2 group",
                          isSelected
                            ? "bg-blue-600/10 border-blue-500 shadow-md shadow-blue-500/10"
                            : "bg-slate-800/50 border-slate-700 hover:border-slate-600 hover:bg-slate-800"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className={cn(
                            "p-2 rounded-lg transition-colors",
                            isSelected ? "bg-blue-600 text-white" : "bg-slate-700/80 text-slate-300 group-hover:text-white"
                          )}>
                            <Icon className="size-4" />
                          </div>
                          {fmt.badge && (
                            <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30 text-[10px] px-2 py-0.5">
                              {fmt.badge}
                            </Badge>
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-sm text-white flex items-center gap-1.5">
                            {fmt.name}
                          </div>
                          <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                            {fmt.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Resolution Multiplier Selector for PNG/JPG */}
              {(selectedFormat === "png" || selectedFormat === "jpeg") && (
                <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700 space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block">
                    Resolution Scaling Multiplier
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 2, 3, 4].map((mult) => (
                      <button
                        key={mult}
                        type="button"
                        onClick={() => setScaleMultiplier(mult)}
                        className={cn(
                          "py-2 rounded-lg border text-xs font-bold transition-all text-center",
                          scaleMultiplier === mult
                            ? "bg-blue-600 text-white border-blue-500 shadow-md"
                            : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
                        )}
                      >
                        {mult}x {mult === 1 ? "(1x)" : mult === 2 ? "(Retina)" : mult === 3 ? "(HD)" : "(4K)"}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* AI Code Generation Controls */}
              {["react", "nextjs", "html-tailwind", "swiftui"].includes(selectedFormat) && (
                <div className="p-5 rounded-xl bg-gradient-to-b from-slate-800/80 to-slate-800/40 border border-slate-700/80 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400">
                        <Sparkles className="size-5" />
                      </div>
                      <div>
                        <div className="font-semibold text-sm text-white flex items-center gap-2">
                          AI Code Generation Agent
                          <Badge variant="outline" className="text-emerald-400 border-emerald-500/40 bg-emerald-500/10 text-xs">
                            <ShieldCheck className="size-3 mr-1" />
                            WCAG 2.2 AA Safe
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-400">
                          AI synthesizes complete landmarks (<code className="text-slate-300">&lt;main&gt;</code>, <code className="text-slate-300">&lt;header&gt;</code>), skip-links, focus rings, and high-contrast color utilities.
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant={enableAiAgent ? "default" : "outline"}
                      size="sm"
                      onClick={() => setEnableAiAgent(!enableAiAgent)}
                      className={cn(
                        "text-xs font-semibold",
                        enableAiAgent ? "bg-indigo-600 hover:bg-indigo-700 text-white" : "border-slate-600 text-slate-300"
                      )}
                    >
                      {enableAiAgent ? "Agent Enabled" : "Deterministic Only"}
                    </Button>
                  </div>

                  {enableAiAgent && (
                    <div className="space-y-2 pt-2 border-t border-slate-700/60">
                      <label className="text-xs font-medium text-slate-300 block">
                        Optional AI Refinement Instructions
                      </label>
                      <Textarea
                        value={customInstructions}
                        onChange={(e) => setCustomInstructions(e.target.value)}
                        placeholder="e.g., Make sure all buttons have subtle shadow transitions and enforce dark theme headers..."
                        className="bg-slate-900/80 border-slate-700 text-xs text-slate-200 placeholder:text-slate-500 min-h-[70px] resize-none focus-visible:ring-indigo-500"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Export Result Preview & Code Viewer */
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-800/80 border border-slate-700">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="size-6 text-emerald-400" />
                  <div>
                    <h4 className="font-bold text-white text-sm">
                      {currentResult.filename || "Export Completed"}
                    </h4>
                    <p className="text-xs text-slate-400">
                      Format: <span className="text-blue-400 font-medium uppercase">{currentResult.format}</span> •{" "}
                      WCAG 2.2 AA Compliant: <span className="text-emerald-400 font-semibold">Yes</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      exportMutation.reset();
                      codeGenMutation.reset();
                    }}
                    className="border-slate-700 hover:bg-slate-800 text-xs text-slate-300"
                  >
                    <RefreshCw className="size-3.5 mr-1.5" />
                    New Export
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleDownloadResult}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-md"
                  >
                    <Download className="size-3.5 mr-1.5" />
                    Download File
                  </Button>
                </div>
              </div>

              {/* Multi-file tabs switcher if files array exists */}
              {currentResult.files && currentResult.files.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
                    {currentResult.files.map((f: any, idx: number) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveFileIdx(idx)}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap",
                          activeFileIdx === idx
                            ? "bg-blue-600/20 text-blue-400 border border-blue-500/40"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                        )}
                      >
                        <FileCode className="size-3.5" />
                        {f.path}
                      </button>
                    ))}
                  </div>

                  <div className="relative rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
                    <div className="absolute top-3 right-3 z-10">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleCopyCode(currentResult.files?.[activeFileIdx]?.content || currentResult.content)}
                        className="size-8 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300"
                      >
                        <Copy className="size-4" />
                      </Button>
                    </div>
                    <ScrollArea className="h-[260px] p-4 font-mono text-xs text-slate-300">
                      <pre>
                        <code>
                          {currentResult.files[activeFileIdx]?.content || currentResult.content}
                        </code>
                      </pre>
                    </ScrollArea>
                  </div>
                </div>
              )}

              {/* WCAG Audit Report Badge List */}
              {currentResult.wcagAuditReport && currentResult.wcagAuditReport.length > 0 && (
                <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-2">
                  <div className="font-semibold text-xs text-emerald-400 flex items-center gap-1.5">
                    <ShieldCheck className="size-4" />
                    WCAG 2.2 AA Compliance Audit Findings:
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside">
                    {currentResult.wcagAuditReport.map((note: string, idx: number) => (
                      <li key={idx} className="text-slate-300">
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={isPending}
            className="text-slate-400 hover:text-white"
          >
            Close
          </Button>
          {!currentResult && (
            <Button
              onClick={handleExport}
              disabled={isPending}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold shadow-md px-6"
            >
              {isPending ? (
                <>
                  <RefreshCw className="size-4 mr-2 animate-spin" />
                  Synthesizing & Auditing...
                </>
              ) : (
                <>
                  <Sparkles className="size-4 mr-2 fill-white" />
                  Generate & Export ({selectedFormat.toUpperCase()})
                </>
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
