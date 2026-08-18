import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, Loader, Sparkles, Upload, Wand2, Image as ImageIcon } from "lucide-react";

import { 
  ActiveTool, 
  Editor,
} from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { useGetImages } from "@/features/images/api/use-get-images";
import { cn } from "@/lib/utils";
import { UploadButton } from "@/lib/uploadthing";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

interface ImageSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const STYLE_PRESETS = [
  { label: "SaaS Minimalist", value: "clean minimalist SaaS website graphic, professional UI" },
  { label: "Dark Glassmorphism", value: "dark mode SaaS interface, glowing neon purple glassmorphism" },
  { label: "Photorealistic", value: "photorealistic product photography, studio lighting, 8k" },
  { label: "3D Render", value: "3D isometric render, blender style, clay mockup" },
  { label: "Abstract Art", value: "abstract liquid gradient background, vibrant colors" },
];

export const ImageSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: ImageSidebarProps) => {
  const { data, isLoading, isError } = useGetImages();

  // AI Image Gen States
  const [prompt, setPrompt] = useState("");
  const [selectedStyle, setSelectedStyle] = useState(STYLE_PRESETS[0].value);
  const [aspectRatio, setAspectRatio] = useState<"16:9" | "1:1" | "9:16">("16:9");
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState("");
  const [activeTab, setActiveTab] = useState<"ai" | "library" | "upload">("ai");

  const onClose = () => {
    onChangeActiveTool("select");
  };

  const handleGenerateImage = async () => {
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setGenError("");

    try {
      const response = await fetch("/api/gateway/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `${prompt}, ${selectedStyle}`,
          aspectRatio,
        }),
      });

      const json = await response.json();

      if (!response.ok || !json.data?.imageUrl) {
        throw new Error(json.error || "Failed to generate image via FLUX AI Gateway");
      }

      // Automatically add generated image to Fabric canvas
      editor?.addImage(json.data.imageUrl);
      setPrompt("");
    } catch (err: any) {
      console.error("AI Image Generation Error:", err);
      setGenError(err?.message || "Generation failed. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <aside
      className={cn(
        "bg-white dark:bg-slate-900 relative border-r z-[40] w-[360px] h-full flex flex-col shadow-lg",
        activeTool === "images" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title="Image Engine"
        description="Generate with FLUX AI or insert stock assets"
      />

      {/* Mode Tabs */}
      <div className="flex border-b px-4 py-2 bg-slate-50 dark:bg-slate-950 gap-x-1">
        <button
          onClick={() => setActiveTab("ai")}
          className={cn(
            "flex-1 py-1.5 text-xs font-bold rounded-lg flex items-center justify-center gap-x-1.5 transition-all",
            activeTab === "ai"
              ? "bg-purple-600 text-white shadow-sm"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
          )}
        >
          <Sparkles className="size-3.5 fill-amber-400 text-amber-400" />
          AI FLUX Generator
        </button>
        <button
          onClick={() => setActiveTab("library")}
          className={cn(
            "flex-1 py-1.5 text-xs font-bold rounded-lg flex items-center justify-center gap-x-1.5 transition-all",
            activeTab === "library"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
          )}
        >
          <ImageIcon className="size-3.5" />
          Stock Library
        </button>
      </div>

      <ScrollArea className="flex-1">
        {activeTab === "ai" && (
          <div className="p-4 space-y-4">
            {/* AI Image Generation Section */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-x-1.5">
                <Wand2 className="size-3.5 text-purple-600" />
                Prompt Description
              </label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. Modern dark SaaS hero background with glassmorphism cards and purple neon glow..."
                rows={3}
                className="text-xs resize-none leading-relaxed"
              />
            </div>

            {/* Style Presets */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                Visual Style Preset
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {STYLE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() => setSelectedStyle(preset.value)}
                    className={cn(
                      "p-2 rounded-lg border text-[11px] font-medium text-left truncate transition-all",
                      selectedStyle === preset.value
                        ? "border-purple-600 bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-bold"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Aspect Ratio Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                Aspect Ratio
              </label>
              <div className="flex gap-x-2">
                {(["16:9", "1:1", "9:16"] as const).map((ratio) => (
                  <button
                    key={ratio}
                    onClick={() => setAspectRatio(ratio)}
                    className={cn(
                      "flex-1 py-1.5 rounded-lg border text-xs font-bold text-center transition-all",
                      aspectRatio === ratio
                        ? "border-blue-600 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-100"
                    )}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            {genError && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 text-red-600 text-xs font-medium">
                {genError}
              </div>
            )}

            <Button
              onClick={handleGenerateImage}
              disabled={isGenerating || !prompt.trim()}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:opacity-90 text-white font-bold shadow-md h-10"
            >
              {isGenerating ? (
                <>
                  <Loader className="size-4 mr-2 animate-spin" />
                  Generating via FLUX...
                </>
              ) : (
                <>
                  <Sparkles className="size-4 mr-2 fill-amber-400 text-amber-400" />
                  Generate AI Image (FLUX)
                </>
              )}
            </Button>
          </div>
        )}

        {activeTab === "library" && (
          <div className="p-4 space-y-4">
            <div className="border-b pb-4">
              <UploadButton
                appearance={{
                  button: "w-full text-xs font-bold h-9 bg-slate-900 text-white",
                  allowedContent: "hidden"
                }}
                content={{
                  button: "Upload Custom Image"
                }}
                endpoint="imageUploader"
                onClientUploadComplete={(res) => {
                  if (res?.[0]?.url) {
                    editor?.addImage(res[0].url);
                  }
                }}
              />
            </div>

            {isLoading && (
              <div className="flex items-center justify-center py-12">
                <Loader className="size-5 text-blue-600 animate-spin" />
              </div>
            )}

            {isError && (
              <div className="flex flex-col gap-y-2 items-center justify-center py-8">
                <AlertTriangle className="size-5 text-amber-500" />
                <p className="text-muted-foreground text-xs font-medium">Failed to load stock images</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {data && data.map((image) => {
                return (
                  <button
                    onClick={() => editor?.addImage(image.urls.regular)}
                    key={image.id}
                    className="relative w-full h-[100px] group hover:opacity-85 transition bg-muted rounded-xl overflow-hidden border shadow-sm"
                  >
                    <Image
                      fill
                      src={image.urls.small}
                      alt={image.description || "Stock Image"}
                      className="object-cover"
                    />
                    <Link
                      target="_blank"
                      href={image.links.html}
                      className="opacity-0 group-hover:opacity-100 absolute left-0 bottom-0 w-full text-[10px] truncate text-white hover:underline p-1 bg-black/60 text-left"
                    >
                      {image.user.first_name} {image.user.last_name}
                    </Link>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </ScrollArea>

      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
