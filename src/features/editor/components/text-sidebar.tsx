import { useState } from "react";
import { Sparkles, Loader, Wand2, Type, Heading, AlignLeft } from "lucide-react";

import { 
  ActiveTool, 
  Editor, 
} from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface TextSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const TextSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: TextSidebarProps) => {
  const [topic, setTopic] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTask, setActiveTask] = useState<string | null>(null);

  const onClose = () => {
    onChangeActiveTool("select");
  };

  const handleAICopy = async (type: "headline" | "subheadline" | "cta" | "bullets") => {
    if (!topic.trim()) return;

    setIsGenerating(true);
    setActiveTask(type);

    try {
      let promptText = "";
      if (type === "headline") {
        promptText = `Write ONE punchy, high-converting marketing headline (max 8 words) for: ${topic}. Return ONLY the plain text string, no quotes or markdown.`;
      } else if (type === "subheadline") {
        promptText = `Write ONE persuasive subheadline (12-18 words) explaining the core benefit of: ${topic}. Return ONLY plain text string.`;
      } else if (type === "cta") {
        promptText = `Write ONE action-oriented call to action button text (2-4 words) for: ${topic}. Return ONLY plain text string.`;
      } else if (type === "bullets") {
        promptText = `Write 3 key feature bullet points for: ${topic}. Format as plain text lines with bullet dot symbol •.`;
      }

      const response = await fetch("/api/gateway/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskCode: "COPYWRITING",
          prompt: promptText,
        }),
      });

      const json = await response.json();
      const generatedText = json.data?.text || json.data?.json?.text || "";

      if (generatedText) {
        if (type === "headline") {
          editor?.addText(generatedText, { fontSize: 72, fontWeight: 700 });
        } else if (type === "subheadline") {
          editor?.addText(generatedText, { fontSize: 36, fontWeight: 400 });
        } else if (type === "cta") {
          editor?.addText(generatedText, { fontSize: 24, fontWeight: 600, fill: "#2563eb" });
        } else {
          editor?.addText(generatedText, { fontSize: 28, fontWeight: 400 });
        }
      }
    } catch (err) {
      console.error("AI Copy generation error:", err);
    } finally {
      setIsGenerating(false);
      setActiveTask(null);
    }
  };

  return (
    <aside
      className={cn(
        "bg-white dark:bg-slate-900 relative border-r z-[40] w-[360px] h-full flex flex-col shadow-lg",
        activeTool === "text" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title="Typography & AI Copy"
        description="Add text or generate copy via Groq Llama 3.3"
      />

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* AI Copywriter Section */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/10 via-blue-500/5 to-slate-950/20 border border-purple-500/20 space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="ai-copywriter-input" className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300 flex items-center gap-x-1.5 cursor-pointer">
                <Sparkles className="size-3.5 fill-purple-500 text-purple-500" />
                AI Copywriter (Groq Llama)
              </label>
              <Badge variant="outline" className="text-[9px] font-mono border-purple-500/30 text-purple-400">
                70B Model
              </Badge>
            </div>

            <Input
              id="ai-copywriter-input"
              name="aiCopywriterInput"
              aria-label="AI Copywriter topic prompt"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. AI-Powered Design Tool for SaaS Startups..."
              className="text-xs bg-white dark:bg-slate-950"
            />

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                disabled={isGenerating || !topic.trim()}
                onClick={() => handleAICopy("headline")}
                className="text-[11px] font-semibold h-8 border-purple-500/30 hover:bg-purple-500/10"
              >
                {isGenerating && activeTask === "headline" ? (
                  <Loader className="size-3 mr-1 animate-spin text-purple-600" />
                ) : (
                  <Wand2 className="size-3 mr-1 text-purple-600" />
                )}
                Headline
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={isGenerating || !topic.trim()}
                onClick={() => handleAICopy("subheadline")}
                className="text-[11px] font-semibold h-8 border-blue-500/30 hover:bg-blue-500/10"
              >
                {isGenerating && activeTask === "subheadline" ? (
                  <Loader className="size-3 mr-1 animate-spin text-blue-600" />
                ) : (
                  <Wand2 className="size-3 mr-1 text-blue-600" />
                )}
                Subheadline
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={isGenerating || !topic.trim()}
                onClick={() => handleAICopy("cta")}
                className="text-[11px] font-semibold h-8 border-emerald-500/30 hover:bg-emerald-500/10"
              >
                {isGenerating && activeTask === "cta" ? (
                  <Loader className="size-3 mr-1 animate-spin text-emerald-600" />
                ) : (
                  <Wand2 className="size-3 mr-1 text-emerald-600" />
                )}
                CTA Button
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={isGenerating || !topic.trim()}
                onClick={() => handleAICopy("bullets")}
                className="text-[11px] font-semibold h-8 border-amber-500/30 hover:bg-amber-500/10"
              >
                {isGenerating && activeTask === "bullets" ? (
                  <Loader className="size-3 mr-1 animate-spin text-amber-600" />
                ) : (
                  <Wand2 className="size-3 mr-1 text-amber-600" />
                )}
                Feature Bullets
              </Button>
            </div>
          </div>

          {/* Standard Text Primitives */}
          <div className="space-y-3 pt-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              Standard Primitives
            </label>

            <Button
              className="w-full h-11 justify-start px-4"
              variant="outline"
              onClick={() => editor?.addText("Textbox")}
            >
              <Type className="size-4 mr-2 text-slate-500" />
              Add Textbox
            </Button>

            <Button
              className="w-full h-14 justify-start px-4"
              variant="secondary"
              onClick={() => editor?.addText("Heading", {
                fontSize: 80,
                fontWeight: 700,
              })}
            >
              <Heading className="size-5 mr-3 text-blue-600" />
              <span className="text-xl font-bold">Add Heading</span>
            </Button>

            <Button
              className="w-full h-12 justify-start px-4"
              variant="secondary"
              onClick={() => editor?.addText("Subheading", {
                fontSize: 44,
                fontWeight: 600,
              })}
            >
              <Type className="size-4 mr-3 text-slate-600" />
              <span className="text-base font-semibold">Add Subheading</span>
            </Button>

            <Button
              className="w-full h-12 justify-start px-4"
              variant="secondary"
              onClick={() => editor?.addText("Paragraph Text...", {
                fontSize: 32,
              })}
            >
              <AlignLeft className="size-4 mr-3 text-slate-500" />
              <span className="text-sm font-normal">Add Paragraph</span>
            </Button>
          </div>
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
