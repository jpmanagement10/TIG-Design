import { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Loader, Bot, User, Wand2, Plus, Zap, RefreshCw, X, Paperclip, Image as ImageIcon } from "lucide-react";
import { fabric } from "fabric";

import { ActiveTool, Editor } from "@/features/editor/types";
import { SemanticIntentParser } from "@/features/ai/intent-parser";
import { ComponentVariantRegistry, getRenderer } from "@/core/components/component-registry";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { RequirementEngine } from "@/features/ai/planning/requirement-engine";
import { IntentClassifier } from "@/features/ai/planning/intent-classifier";
import { LayoutPlanner } from "@/features/ai/planning/layout-planner";
import { ComponentPlanner } from "@/features/ai/planning/component-planner";
import { InstructionCompiler } from "@/features/ai/planning/instruction-compiler";

interface AiSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  objectsCreated?: number;
  timestamp: string;
  image?: string; // optional attached image data URL
}

const QUICK_PROMPTS = [
  "Add a Hero section with a bold headline & CTA button",
  "Add a 3-column Feature Grid card section",
  "Add a Dark Mode Pricing Card container",
  "Add a Customer Testimonial section",
];

const synthesizeVectorUiComponent = (editor: Editor, promptText: string): number => {
  const lower = promptText.toLowerCase();
  const selectedY = editor.selectedObjects.length > 0 ? (editor.selectedObjects[0].top || 200) + 220 : 250;
  const startX = 200;

  // 1. HERO SECTION
  if (lower.includes("hero")) {
    editor.addRectangle({ left: startX, top: selectedY, width: 920, height: 460, fill: "#0f172a", rx: 24, ry: 24, stroke: "#1e293b", strokeWidth: 2 });
    editor.addRectangle({ left: startX + 50, top: selectedY + 40, width: 170, height: 34, fill: "#1e293b", rx: 17, ry: 17, stroke: "#38bdf8", strokeWidth: 1 });
    editor.addText("✨ AI SPATIAL CANVAS", { left: startX + 65, top: selectedY + 48, fontSize: 13, fontWeight: 700, fill: "#38bdf8" });
    editor.addText("Build Production UI 10x Faster with AI", { left: startX + 50, top: selectedY + 95, fontSize: 44, fontWeight: 800, fill: "#f8fafc", width: 800 });
    editor.addText("Drag-and-drop spatial canvas engine with AI co-pilots, live code handoff, and multi-resolution vector exports.", { left: startX + 50, top: selectedY + 210, fontSize: 20, fill: "#94a3b8", width: 780 });
    editor.addRectangle({ left: startX + 50, top: selectedY + 310, width: 220, height: 52, fill: "#2563eb", rx: 12, ry: 12 });
    editor.addText("🚀 Start Building Free", { left: startX + 80, top: selectedY + 325, fontSize: 17, fontWeight: 700, fill: "#ffffff" });
    editor.addRectangle({ left: startX + 290, top: selectedY + 310, width: 160, height: 52, fill: "#334155", rx: 12, ry: 12, stroke: "#475569", strokeWidth: 1 });
    editor.addText("📖 View Docs", { left: startX + 325, top: selectedY + 325, fontSize: 17, fontWeight: 600, fill: "#f8fafc" });
    return 8;
  }

  // 2. PRICING CARD SECTION
  if (lower.includes("pricing") || lower.includes("plan") || lower.includes("tier")) {
    editor.addRectangle({ left: startX, top: selectedY, width: 380, height: 540, fill: "#0f172a", rx: 20, ry: 20, stroke: "#38bdf8", strokeWidth: 3 });
    editor.addRectangle({ left: startX + 110, top: selectedY + 24, width: 160, height: 30, fill: "#0284c7", rx: 15, ry: 15 });
    editor.addText("🔥 MOST POPULAR", { left: startX + 130, top: selectedY + 31, fontSize: 12, fontWeight: 800, fill: "#ffffff" });
    editor.addText("PRO PLAN", { left: startX + 40, top: selectedY + 75, fontSize: 24, fontWeight: 800, fill: "#38bdf8" });
    editor.addText("$49", { left: startX + 40, top: selectedY + 115, fontSize: 52, fontWeight: 900, fill: "#ffffff" });
    editor.addText("/ month, billed annually", { left: startX + 140, top: selectedY + 138, fontSize: 14, fill: "#64748b" });
    editor.addRectangle({ left: startX + 40, top: selectedY + 185, width: 300, height: 1, fill: "#1e293b" });
    editor.addText("✓ Unlimited Spatial Canvases\n✓ Tier 1 AI Gateway Access\n✓ 4K Resolution Vector Export\n✓ Live Co-Design Sync\n✓ Priority API Routing", { left: startX + 40, top: selectedY + 205, fontSize: 16, fill: "#cbd5e1" });
    editor.addRectangle({ left: startX + 40, top: selectedY + 440, width: 300, height: 50, fill: "#0284c7", rx: 12, ry: 12 });
    editor.addText("Get Started Now →", { left: startX + 110, top: selectedY + 455, fontSize: 17, fontWeight: 700, fill: "#ffffff" });
    return 8;
  }

  // 3. FEATURE GRID / CARDS SECTION
  if (lower.includes("feature") || lower.includes("grid") || lower.includes("card")) {
    editor.addRectangle({ left: startX, top: selectedY, width: 960, height: 380, fill: "#090d16", rx: 24, ry: 24, stroke: "#1e293b", strokeWidth: 1 });
    editor.addText("Engineered for Speed & Precision", { left: startX + 40, top: selectedY + 30, fontSize: 32, fontWeight: 800, fill: "#f8fafc" });
    
    const features = [
      { title: "⚡ Instant AI Gateway", desc: "Sub-millisecond model routing via Groq, NVIDIA NIM, and GitHub Marketplace." },
      { title: "🔒 Enterprise WCAG 2.2", desc: "Automatic color contrast auditing and semantic tree access controls." },
      { title: "🎨 Design Token Engine", desc: "Sync typography, color palettes, and component states seamlessly." },
    ];

    features.forEach((feat, idx) => {
      const cardX = startX + 40 + idx * 295;
      editor.addRectangle({ left: cardX, top: selectedY + 95, width: 275, height: 230, fill: "#1e293b", rx: 16, ry: 16, stroke: "#334155", strokeWidth: 1 });
      editor.addText(feat.title, { left: cardX + 20, top: selectedY + 120, fontSize: 18, fontWeight: 700, fill: "#38bdf8", width: 235 });
      editor.addText(feat.desc, { left: cardX + 20, top: selectedY + 165, fontSize: 14, fill: "#94a3b8", width: 235 });
      editor.addRectangle({ left: cardX + 20, top: selectedY + 265, width: 100, height: 32, fill: "#0f172a", rx: 8, ry: 8 });
      editor.addText("Learn More", { left: cardX + 32, top: selectedY + 273, fontSize: 12, fontWeight: 600, fill: "#38bdf8" });
    });
    return 14;
  }

  // 4. TESTIMONIAL / REVIEWS SECTION
  if (lower.includes("testimonial") || lower.includes("review") || lower.includes("customer")) {
    editor.addRectangle({ left: startX, top: selectedY, width: 860, height: 340, fill: "#0f172a", rx: 24, ry: 24, stroke: "#1e293b", strokeWidth: 2 });
    editor.addRectangle({ left: startX + 50, top: selectedY + 40, width: 140, height: 32, fill: "#1e293b", rx: 16, ry: 16 });
    editor.addText("⭐⭐⭐⭐⭐ 5.0", { left: startX + 65, top: selectedY + 47, fontSize: 13, fontWeight: 700, fill: "#fbbf24" });
    editor.addText("\"TigDesign transformed our entire workflow. We went from Figma mockups to production-ready Next.js code in less than 10 minutes. The AI spatial co-pilot is pure magic!\"", { left: startX + 50, top: selectedY + 90, fontSize: 22, fontWeight: 600, fill: "#f8fafc", width: 760 });
    editor.addRectangle({ left: startX + 50, top: selectedY + 240, width: 50, height: 50, fill: "#2563eb", rx: 25, ry: 25 });
    editor.addText("SC", { left: startX + 64, top: selectedY + 254, fontSize: 18, fontWeight: 800, fill: "#ffffff" });
    editor.addText("Sarah Chen", { left: startX + 115, top: selectedY + 244, fontSize: 18, fontWeight: 700, fill: "#ffffff" });
    editor.addText("VP of Product Design @ VibeTech", { left: startX + 115, top: selectedY + 268, fontSize: 14, fill: "#64748b" });
    return 7;
  }

  // 5. GENERIC / CUSTOM COMPONENT FALLBACK (Container Card + Header + Subtext + CTA Button Box)
  const title = promptText.length > 45 ? promptText.substring(0, 45) + "..." : promptText;
  editor.addRectangle({ left: startX, top: selectedY, width: 740, height: 320, fill: "#0f172a", rx: 20, ry: 20, stroke: "#1e293b", strokeWidth: 2 });
  editor.addRectangle({ left: startX + 40, top: selectedY + 35, width: 150, height: 30, fill: "#1e293b", rx: 15, ry: 15 });
  editor.addText("✨ AI COMPONENT", { left: startX + 52, top: selectedY + 42, fontSize: 11, fontWeight: 800, fill: "#38bdf8" });
  editor.addText(title, { left: startX + 40, top: selectedY + 80, fontSize: 32, fontWeight: 800, fill: "#ffffff", width: 660 });
  editor.addText("Synthesized vector UI component container with responsive layout traits and accessible contrast styling.", { left: startX + 40, top: selectedY + 160, fontSize: 17, fill: "#94a3b8", width: 660 });
  editor.addRectangle({ left: startX + 40, top: selectedY + 235, width: 180, height: 48, fill: "#2563eb", rx: 10, ry: 10 });
  editor.addText("Explore Action →", { left: startX + 65, top: selectedY + 250, fontSize: 15, fontWeight: 700, fill: "#ffffff" });
  return 6;
};

export const AiSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: AiSidebarProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      role: "assistant",
      content: "Hello! I am your AI Spatial Design Partner powered by Qwen QwQ & DeepSeek. Describe any section, attach a screenshot/wireframe, or ask me to build an artboard on your canvas.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputPrompt, setInputPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onClose = () => {
    onChangeActiveTool("select");
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isGenerating]);

  const handleSendMessage = async (promptToSend?: string) => {
    const text = (promptToSend || inputPrompt).trim();
    if ((!text && !attachedImage) || isGenerating) return;

    const currentImage = attachedImage;
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text || "Synthesize UI layout from attached screenshot wireframe",
      image: currentImage || undefined,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!promptToSend) setInputPrompt("");
    setAttachedImage(null);
    setIsGenerating(true);

    try {
      // Phase 1 Architecture Pipeline Execution
      const reqSpec = RequirementEngine.buildSpecification({ promptText: text, attachedImage: currentImage });
      const intentClass = IntentClassifier.classify(reqSpec);
      const layoutPlan = LayoutPlanner.plan(intentClass, reqSpec);
      const designSpec = ComponentPlanner.compileSpecification(intentClass, reqSpec, layoutPlan);
      const compiledInstructions = InstructionCompiler.compile(designSpec, text);

      // Call AI Gateway with compiled instructions & task mode
      const taskCodeToUse = currentImage ? "UI_GENERATION_IMAGE" : "UI_GENERATION";
      const messagesToSend = [
        { role: "system", content: compiledInstructions.systemPrompt },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: compiledInstructions.userInstruction },
      ];

      const response = await fetch("/api/gateway/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskCode: taskCodeToUse,
          prompt: compiledInstructions.userInstruction,
          image: currentImage,
          messages: messagesToSend,
        }),
      });

      const json = await response.json();
      const rawText = json.data?.text || "";

      // Parse Semantic Intent ADST
      const intent = SemanticIntentParser.parse(rawText, text);
      let createdCount = 0;

      if (editor && intent.sections.length > 0) {
        // Clear canvas to prevent messy overlapping loose text
        editor.canvas.clear();

        const artboardX = 100;
        const artboardY = 100;

        // Heights mapping for dynamic spacing
        const SECTION_HEIGHTS: Record<string, number> = {
          NAVBAR: 85,
          HERO: 510,
          FEATURE_GRID: 470,
          PRICING: 540,
          TESTIMONIAL: 350,
          CTA: 310,
          FOOTER: 260,
        };

        if (intent.taskMode === "COMPONENT") {
          // Render isolated single component on canvas without full artboard wrapper
          const startX = 200;
          const startY = 200;
          const sec = intent.sections[0];
          const renderer = getRenderer(sec.type) || getRenderer("HERO");
          if (renderer) {
            const objects = renderer({ variant: sec.variant, startX, startY, themeId: intent.themeId, data: sec.data });
            if (objects.length > 0) {
              objects.forEach((obj) => editor.canvas.add(obj));
              createdCount += objects.length;
            }
          }
        } else {
          // Render Full Landing Page Artboard
          const artboardObjects = ComponentVariantRegistry.renderArtboardFrame(artboardX, artboardY, "Penpot-Grade AI Canvas Frame");
          artboardObjects.forEach((obj) => editor.canvas.add(obj));
          createdCount += artboardObjects.length;

          const startX = artboardX + 100;
          let currentY = artboardY + 75;

          for (const sec of intent.sections) {
            const renderer = getRenderer(sec.type) || getRenderer("HERO");
            if (renderer) {
              const objects = renderer({ variant: sec.variant, startX, startY: currentY, themeId: intent.themeId, data: sec.data });
              if (objects.length > 0) {
                objects.forEach((obj) => editor.canvas.add(obj));
                createdCount += objects.length;
              }
            }
            currentY += SECTION_HEIGHTS[sec.type] || 510;
          }
        }
        editor.canvas.renderAll();
      }

      const replyText = `Synthesized ${createdCount} vector UI component layers cleanly on your canvas matching your semantic design tokens.`;

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: replyText,
        objectsCreated: createdCount,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error("AI Assistant error:", err);
      const errorMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "Sorry, I ran into an error synthesizing design objects. Please try again.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <aside
      className={cn(
        "bg-white dark:bg-slate-900 relative border-r z-[40] w-[360px] h-full flex flex-col shadow-lg",
        activeTool === "ai" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title="AI Spatial Co-Pilot"
        description="Describe design tasks to synthesize canvas objects"
      />

      {/* Quick Prompts Bar */}
      <div className="p-3 border-b bg-slate-50 dark:bg-slate-950 space-y-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-x-1">
          <Zap className="size-3 text-amber-500" />
          Quick Actions
        </span>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              disabled={isGenerating}
              onClick={() => handleSendMessage(q)}
              className="text-[10px] px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-purple-50 dark:hover:bg-purple-950 hover:text-purple-600 transition-all font-medium truncate max-w-[150px]"
            >
              + {q.split(" ")[1]} {q.split(" ")[2]}
            </button>
          ))}
        </div>
      </div>

      {/* Messages Thread */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                "flex gap-x-2 text-xs",
                m.role === "user" ? "justify-end" : "justify-start"
              )}
            >
              {m.role === "assistant" && (
                <div className="size-6 rounded-full bg-purple-600 flex items-center justify-center text-white flex-shrink-0 mt-0.5 shadow-sm">
                  <Bot className="size-3.5" />
                </div>
              )}

              <div
                className={cn(
                  "p-3 rounded-2xl max-w-[82%] space-y-1 shadow-sm leading-relaxed",
                  m.role === "user"
                    ? "bg-blue-600 text-white rounded-br-none"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-none border border-slate-200 dark:border-slate-700"
                )}
              >
                <p>{m.content}</p>

                {m.image && (
                  <div className="mt-2 rounded-lg overflow-hidden border border-slate-700 max-w-[200px]">
                    <img src={m.image} alt="Attached UI Wireframe" className="w-full h-auto object-cover max-h-32" />
                  </div>
                )}
                
                {m.objectsCreated ? (
                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[9px] font-mono mt-1">
                    ✓ Added {m.objectsCreated} Vector Layers to Canvas
                  </Badge>
                ) : null}

                <span className="block text-[9px] opacity-60 text-right">{m.timestamp}</span>
              </div>

              {m.role === "user" && (
                <div className="size-6 rounded-full bg-slate-700 flex items-center justify-center text-white flex-shrink-0 mt-0.5 shadow-sm">
                  <User className="size-3.5" />
                </div>
              )}
            </div>
          ))}

          {isGenerating && (
            <div className="flex gap-x-2 text-xs">
              <div className="size-6 rounded-full bg-purple-600 flex items-center justify-center text-white flex-shrink-0 mt-0.5">
                <Bot className="size-3.5" />
              </div>
              <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-bl-none flex items-center gap-x-2">
                <Loader className="size-3.5 animate-spin text-purple-600" />
                <span>Synthesizing vector layers via Qwen QwQ...</span>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input Footer */}
      <div className="p-3 border-t bg-white dark:bg-slate-900 space-y-2">
        {/* Image Upload Button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isGenerating}
          className="flex items-center gap-1 px-2 py-1 text-sm bg-gray-100 dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-md hover:bg-gray-200 dark:hover:bg-slate-700 transition"
        >
          <Paperclip className="size-4" />
          Attach Image
        </button>

        {/* Hidden File Upload Input */}
        <input
          id="ai-file-upload-input"
          name="aiFileUploadInput"
          aria-label="Upload wireframe image"
          type="file"
          ref={fileInputRef}
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
        />

        {/* Attached Image Thumbnail Pill */}
        {attachedImage && (
          <div className="relative inline-flex items-center gap-x-2 bg-slate-100 dark:bg-slate-800 p-1.5 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs mt-2">
            <img src={attachedImage} alt="Attachment" className="size-8 object-cover rounded" />
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">Wireframe Image Attached</span>
            <button
              onClick={() => setAttachedImage(null)}
              className="ml-auto text-slate-400 hover:text-red-400 p-0.5 rounded-full"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex gap-x-2 items-center"
        >
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => fileInputRef.current?.click()}
            className="size-9 shrink-0 border-slate-300 dark:border-slate-700 text-slate-500 hover:text-purple-500"
            title="Attach Wireframe / UI Screenshot"
          >
            <Paperclip className="size-4" />
          </Button>

          <Input
            id="ai-sidebar-prompt-input"
            name="aiSidebarPromptInput"
            aria-label="Describe UI or attach screenshot"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            disabled={isGenerating}
            placeholder="Describe UI or attach screenshot..."
            className="text-xs h-9 bg-slate-50 dark:bg-slate-950 flex-1"
          />

          <Button
            type="submit"
            size="sm"
            disabled={isGenerating || (!inputPrompt.trim() && !attachedImage)}
            className="h-9 px-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold"
          >
            <Send className="size-3.5" />
          </Button>
        </form>
      </div>

      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
