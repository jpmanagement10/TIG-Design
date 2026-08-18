"use client";

import { useState } from "react";
import { Layers, Plus, Sparkles, Trash2, RefreshCw } from "lucide-react";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { useRegenerateSection } from "@/features/ai/api/use-regenerate-section";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";

interface SectionRegenSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
  projectId?: string;
}

export const SectionRegenSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
  projectId = "current-project",
}: SectionRegenSidebarProps) => {
  const { shouldBlock, triggerPaywall } = usePaywall();
  const regenMutation = useRegenerateSection();

  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [newTitle, setNewTitle] = useState("");

  const sections = editor?.getSections() || [];

  const onRegenerate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (shouldBlock) {
      triggerPaywall();
      return;
    }

    if (!selectedSectionId) {
      toast.error("Please select a section to regenerate");
      return;
    }

    if (!prompt.trim()) {
      toast.error("Please enter instructions for regeneration");
      return;
    }

    regenMutation.mutate(
      {
        projectId,
        prompt: `Section [${selectedSectionId}]: ${prompt}`,
        currentJson: JSON.stringify(editor?.canvas.toObject(["sectionId", "sectionTitle", "isSectionGroup"]) || {}),
      },
      {
        onSuccess: (response: any) => {
          const newObjects = response?.data?.sectionObjects || response?.sectionObjects || [];
          editor?.replaceSectionContent(selectedSectionId, newObjects);
          toast.success("Section regenerated successfully!");
          setPrompt("");
        },
        onError: () => {
          toast.error("Failed to regenerate section");
        },
      }
    );
  };

  const onAddPresetSection = (title: string, sectionId: string, height: number) => {
    editor?.addSectionGroup({
      title,
      sectionId,
      height,
    });
    toast.success(`Added ${title} block`);
  };

  const onAddCustomSection = () => {
    if (!newTitle.trim()) {
      toast.error("Enter a title for the section");
      return;
    }
    const slug = newTitle.toLowerCase().replace(/[^a-z0-9]/g, "_");
    editor?.addSectionGroup({
      title: newTitle,
      sectionId: slug,
      height: 450,
    });
    setNewTitle("");
    toast.success("Added custom section block");
  };

  const onClose = () => {
    onChangeActiveTool("select");
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "sections" ? "visible" : "hidden"
      )}
    >
      <ToolSidebarHeader
        title="Page Sections & AI Regen"
        description="Manage semantic section layers & regenerate content"
      />
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Preset Section Adders */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Add Structural Sections
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAddPresetSection("Header & Nav", "header", 120)}
                className="text-xs justify-start h-8"
              >
                <Plus className="size-3.5 mr-1.5 text-blue-500" />
                Header / Nav
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAddPresetSection("Hero Block", "hero", 600)}
                className="text-xs justify-start h-8"
              >
                <Plus className="size-3.5 mr-1.5 text-amber-500" />
                Hero Section
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAddPresetSection("Features Grid", "features", 500)}
                className="text-xs justify-start h-8"
              >
                <Plus className="size-3.5 mr-1.5 text-emerald-500" />
                Features Grid
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAddPresetSection("Footer Block", "footer", 240)}
                className="text-xs justify-start h-8"
              >
                <Plus className="size-3.5 mr-1.5 text-purple-500" />
                Footer Block
              </Button>
            </div>
            <div className="flex gap-x-2 pt-1">
              <input
                id="custom-section-name"
                name="customSectionName"
                aria-label="Custom section name"
                type="text"
                placeholder="Custom section name..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="flex-1 text-xs px-2.5 py-1.5 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <Button size="sm" onClick={onAddCustomSection} className="h-8 text-xs px-3">
                Add
              </Button>
            </div>
          </div>

          <div className="border-t pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Active Sections ({sections.length})
              </h4>
            </div>
            {sections.length === 0 ? (
              <div className="p-4 bg-slate-50 border rounded-lg text-center space-y-2">
                <Layers className="size-6 text-muted-foreground mx-auto" />
                <p className="text-xs text-muted-foreground">
                  No structural sections on canvas yet. Add preset blocks above or group objects to organize your page layout.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {sections.map((section: any, idx: number) => {
                  const secTitle = section.sectionTitle || `Section ${idx + 1}`;
                  const secId = section.sectionId || `#section_${idx}`;
                  const isSelected = selectedSectionId === secId;

                  return (
                    <div
                      key={secId + idx}
                      onClick={() => setSelectedSectionId(secId)}
                      className={cn(
                        "p-3 border rounded-lg cursor-pointer transition flex items-center justify-between text-xs",
                        isSelected ? "border-blue-500 bg-blue-50/50" : "bg-card hover:border-slate-300"
                      )}
                    >
                      <div className="flex items-center gap-x-2.5 min-w-0">
                        <div className="size-6 rounded bg-secondary flex items-center justify-center shrink-0">
                          <Layers className="size-3.5 text-slate-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 truncate">{secTitle}</p>
                          <p className="text-[10px] text-muted-foreground font-mono">{secId}</p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-red-600 shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          editor?.deleteSection(secId);
                          if (isSelected) setSelectedSectionId(null);
                        }}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* AI Regeneration Form */}
          <form onSubmit={onRegenerate} className="border-t pt-4 space-y-4">
            <div className="flex items-center gap-x-2">
              <Sparkles className="size-4 text-blue-600 fill-blue-600" />
              <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                AI Local Section Regen
              </h4>
            </div>
            <p className="text-xs text-muted-foreground">
              {selectedSectionId
                ? `Regenerating selected block: ${selectedSectionId}`
                : "Select a section from the list above to modify it with AI."}
            </p>
            <Textarea
              disabled={regenMutation.isPending || !selectedSectionId}
              placeholder="e.g. Change this header to have a dark modern theme with bold typography and a pill CTA button..."
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="text-xs resize-none"
            />
            <Button
              disabled={regenMutation.isPending || !selectedSectionId || !prompt.trim()}
              type="submit"
              className="w-full text-xs font-semibold shadow-sm gap-x-2"
            >
              {regenMutation.isPending ? (
                <>
                  <RefreshCw className="size-3.5 animate-spin" />
                  Synthesizing Section...
                </>
              ) : (
                <>
                  <Sparkles className="size-3.5" />
                  Regenerate Section (1 Credit)
                </>
              )}
            </Button>
          </form>
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
