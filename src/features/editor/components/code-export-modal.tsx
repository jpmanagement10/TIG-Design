"use client";

import { useState, useEffect } from "react";
import { Copy, Check, Code2, Loader, Sparkles, Terminal, FileCode, Layers } from "lucide-react";
import { toast } from "sonner";

import { Editor } from "@/features/editor/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface CodeExportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editor: Editor | undefined;
}

export const CodeExportModal = ({
  open,
  onOpenChange,
  editor,
}: CodeExportModalProps) => {
  const [activeTab, setActiveTab] = useState<"react" | "html" | "svg">("react");
  const [code, setCode] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !editor) return;

    const generateCode = async () => {
      setIsGenerating(true);
      setCode("");

      try {
        const selected = editor.selectedObjects;
        const objects = selected.length > 0 ? selected : editor.canvas.getObjects();

        const canvasSummary = objects
          .map((o: any) => {
            if (o.type === "textbox" || o.type === "text") {
              return `Text: "${o.text}" (font: ${o.fontFamily}, size: ${o.fontSize}px, fill: ${o.fill})`;
            }
            if (o.type === "rect") {
              return `Rectangle (w: ${o.width}px, h: ${o.height}px, fill: ${o.fill}, radius: ${o.rx}px)`;
            }
            if (o.type === "circle") {
              return `Circle (radius: ${o.radius}px, fill: ${o.fill})`;
            }
            return `${o.type} element`;
          })
          .join("\n");

        const targetLang = activeTab === "react" ? "React component with Tailwind CSS" : activeTab === "html" ? "HTML5 and Vanilla CSS" : "clean SVG code";

        const response = await fetch("/api/gateway/code", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: `Convert the following canvas layout objects into a production-ready ${targetLang}:\n${canvasSummary}`,
            language: activeTab === "react" ? "typescript" : "html",
            mode: "generate",
          }),
        });

        const json = await response.json();
        const generatedCode = json.data?.code || "// Code generation completed.";
        
        // Strip markdown code fences if returned
        const cleanCode = generatedCode.replace(/```(?:tsx|jsx|html|css|svg)?\s*([\s\S]*?)```/g, "$1").trim();
        setCode(cleanCode);
      } catch (err: any) {
        console.error("Code export error:", err);
        setCode("// Failed to generate code. Please check AI gateway connection.");
      } finally {
        setIsGenerating(false);
      }
    };

    generateCode();
  }, [open, activeTab, editor]);

  const handleCopy = () => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success("Code copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col p-6">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-x-2">
              <Badge className="bg-emerald-600 text-white font-mono text-[10px]">
                GROQ KIMI K2 ENGINE
              </Badge>
              <span className="text-xs text-muted-foreground">•</span>
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                Dev Mode Handoff
              </span>
            </div>
          </div>
          <DialogTitle className="text-xl font-bold tracking-tight flex items-center gap-x-2 mt-1">
            <Code2 className="size-5 text-emerald-500" />
            Code Handoff & Export
          </DialogTitle>
          <DialogDescription>
            Convert canvas vector objects into production-ready React, Tailwind, and CSS code.
          </DialogDescription>
        </DialogHeader>

        {/* Tab Controls */}
        <div className="flex items-center justify-between border-b pb-3 gap-x-2">
          <div className="flex gap-x-1.5 bg-muted p-1 rounded-xl">
            <button
              onClick={() => setActiveTab("react")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-x-1.5 ${
                activeTab === "react" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <FileCode className="size-3.5 text-blue-500" />
              React + Tailwind
            </button>
            <button
              onClick={() => setActiveTab("html")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-x-1.5 ${
                activeTab === "html" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Terminal className="size-3.5 text-amber-500" />
              HTML + CSS
            </button>
            <button
              onClick={() => setActiveTab("svg")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-x-1.5 ${
                activeTab === "svg" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Layers className="size-3.5 text-purple-500" />
              SVG Output
            </button>
          </div>

          <Button
            size="sm"
            onClick={handleCopy}
            disabled={isGenerating || !code}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm"
          >
            {copied ? (
              <>
                <Check className="size-3.5 mr-1.5" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="size-3.5 mr-1.5" />
                Copy Code
              </>
            )}
          </Button>
        </div>

        {/* Code Content Container */}
        <div className="flex-1 min-h-[320px] max-h-[450px] bg-slate-950 rounded-2xl border border-slate-800 p-4 font-mono text-xs text-slate-200 overflow-y-auto relative shadow-inner">
          {isGenerating ? (
            <div className="flex flex-col items-center justify-center h-full space-y-3 py-16 text-slate-400">
              <Loader className="size-6 text-emerald-500 animate-spin" />
              <p className="text-xs font-medium">Synthesizing production code via Kimi K2...</p>
            </div>
          ) : (
            <pre className="leading-relaxed whitespace-pre-wrap">{code}</pre>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
