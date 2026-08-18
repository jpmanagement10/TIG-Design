"use client";

import { useState, useEffect } from "react";
import { FabricObject } from "fabric";
import {
  Layers, 
  Frame, 
  Eye, 
  EyeOff, 
  Lock, 
  Unlock, 
  ChevronUp, 
  ChevronDown, 
  Trash2, 
  Sparkles,
  Smartphone,
  Monitor,
  Tablet,
  Share2,
  Square
} from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ComponentVariantRegistry } from "@/core/components/component-registry";

interface SectionsSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

interface LayerItem {
  id: string;
  name: string;
  type: string;
  visible: boolean;
  locked: boolean;
  object: FabricObject;
}

export const SectionsSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: SectionsSidebarProps) => {
  const [activeTab, setActiveTab] = useState<"layers" | "frames">("layers");
  const [layers, setLayers] = useState<LayerItem[]>([]);

  const onClose = () => {
    onChangeActiveTool("select");
  };

  // Sync canvas objects to layers tree
  const updateLayersList = () => {
    if (!editor?.canvas) return;
    const objects = editor.canvas.getObjects().slice().reverse(); // top to bottom
    const items: LayerItem[] = objects.map((obj, index) => {
      let name = (obj as any).name || (obj as any).text || (obj as any).sectionTitle || obj.type || "Layer";
      if (name.length > 25) name = name.substring(0, 25) + "...";
      return {
        id: (obj as any).id || `layer-${index}-${Date.now()}`,
        name: name,
        type: obj.type || "object",
        visible: obj.visible !== false,
        locked: !!obj.lockMovementX,
        object: obj,
      };
    });
    setLayers(items);
  };

  useEffect(() => {
    if (!editor?.canvas) return;
    updateLayersList();

    const handleCanvasChange = () => updateLayersList();
    editor.canvas.on("object:added", handleCanvasChange);
    editor.canvas.on("object:removed", handleCanvasChange);
    editor.canvas.on("object:modified", handleCanvasChange);
    editor.canvas.on("selection:created", handleCanvasChange);
    editor.canvas.on("selection:updated", handleCanvasChange);
    editor.canvas.on("selection:cleared", handleCanvasChange);

    return () => {
      editor.canvas.off("object:added", handleCanvasChange);
      editor.canvas.off("object:removed", handleCanvasChange);
      editor.canvas.off("object:modified", handleCanvasChange);
      editor.canvas.off("selection:created", handleCanvasChange);
      editor.canvas.off("selection:updated", handleCanvasChange);
      editor.canvas.off("selection:cleared", handleCanvasChange);
    };
  }, [editor?.canvas]);

  const toggleVisibility = (layer: LayerItem, e: React.MouseEvent) => {
    e.stopPropagation();
    layer.object.visible = !layer.object.visible;
    editor?.canvas.renderAll();
    updateLayersList();
  };

  const toggleLock = (layer: LayerItem, e: React.MouseEvent) => {
    e.stopPropagation();
    const isLocked = !layer.object.lockMovementX;
    layer.object.lockMovementX = isLocked;
    layer.object.lockMovementY = isLocked;
    layer.object.lockRotation = isLocked;
    layer.object.lockScalingX = isLocked;
    layer.object.lockScalingY = isLocked;
    layer.object.selectable = !isLocked;
    editor?.canvas.renderAll();
    updateLayersList();
  };

  const selectLayer = (layer: LayerItem) => {
    if (!editor?.canvas || !layer.object.selectable) return;
    editor.canvas.setActiveObject(layer.object);
    editor.canvas.renderAll();
  };

  const moveLayerUp = (layer: LayerItem, e: React.MouseEvent) => {
    e.stopPropagation();
    editor?.canvas.bringObjectForward(layer.object);
    editor?.canvas.renderAll();
    updateLayersList();
  };

  const moveLayerDown = (layer: LayerItem, e: React.MouseEvent) => {
    e.stopPropagation();
    editor?.canvas.sendObjectBackwards(layer.object);
    editor?.canvas.renderAll();
    updateLayersList();
  };

  const deleteLayer = (layer: LayerItem, e: React.MouseEvent) => {
    e.stopPropagation();
    editor?.canvas.remove(layer.object);
    editor?.canvas.renderAll();
    updateLayersList();
  };

  // Create Artboard Frame Presets
  const createFrame = (preset: "desktop" | "mobile" | "tablet" | "social") => {
    if (!editor?.canvas) return;

    let width = 1160;
    let height = 800;
    let title = "Desktop Penpot Frame";

    if (preset === "mobile") {
      width = 390;
      height = 844;
      title = "Mobile Screen Artboard (390x844)";
    } else if (preset === "tablet") {
      width = 834;
      height = 1194;
      title = "Tablet Artboard (834x1194)";
    } else if (preset === "social") {
      width = 1200;
      height = 630;
      title = "Social Banner Artboard (1200x630)";
    }

    const startX = 100;
    const startY = 100;
    const frameObjects = ComponentVariantRegistry.renderArtboardFrame(startX, startY, title);
    frameObjects.forEach((obj) => editor.canvas.add(obj));
    editor.canvas.renderAll();
    updateLayersList();
  };

  return (
    <aside
      className={cn(
        "bg-white dark:bg-slate-900 relative border-r z-[40] w-[360px] h-full flex flex-col shadow-lg",
        activeTool === "sections" ? "visible" : "hidden"
      )}
    >
      <ToolSidebarHeader
        title="Penpot Artboards & Layers"
        description="Manage canvas frames and layer hierarchy"
      />

      {/* Navigation Tabs */}
      <div className="flex border-b bg-slate-50 dark:bg-slate-950 p-1 gap-x-1">
        <button
          onClick={() => setActiveTab("layers")}
          className={cn(
            "flex-1 py-1.5 text-xs font-semibold rounded-md flex items-center justify-center gap-x-1.5 transition",
            activeTab === "layers" 
              ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm" 
              : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
          )}
        >
          <Layers className="size-3.5" />
          Layers Tree ({layers.length})
        </button>

        <button
          onClick={() => setActiveTab("frames")}
          className={cn(
            "flex-1 py-1.5 text-xs font-semibold rounded-md flex items-center justify-center gap-x-1.5 transition",
            activeTab === "frames" 
              ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm" 
              : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
          )}
        >
          <Frame className="size-3.5" />
          Frame Presets
        </button>
      </div>

      <ScrollArea className="flex-1 p-3">
        {activeTab === "layers" ? (
          <div className="space-y-1">
            {layers.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                No objects on canvas. Add shapes, text, or AI artboards to see layers tree.
              </div>
            ) : (
              layers.map((layer) => (
                <div
                  key={layer.id}
                  onClick={() => selectLayer(layer)}
                  className={cn(
                    "flex items-center gap-x-2 p-2 rounded-lg border text-xs cursor-pointer transition group hover:border-blue-500/50",
                    layer.object === editor?.canvas.getActiveObject()
                      ? "bg-blue-500/10 border-blue-500/50 text-blue-600 dark:text-blue-400"
                      : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                  )}
                >
                  <Square className="size-3 text-slate-400 shrink-0" />
                  <span className="font-medium truncate flex-1">{layer.name}</span>

                  <div className="flex items-center gap-x-1 opacity-80 group-hover:opacity-100">
                    <button
                      onClick={(e) => moveLayerUp(layer, e)}
                      title="Bring Layer Forward"
                      className="p-1 hover:text-blue-500"
                    >
                      <ChevronUp className="size-3" />
                    </button>
                    <button
                      onClick={(e) => moveLayerDown(layer, e)}
                      title="Send Layer Backward"
                      className="p-1 hover:text-blue-500"
                    >
                      <ChevronDown className="size-3" />
                    </button>
                    <button
                      onClick={(e) => toggleLock(layer, e)}
                      title={layer.locked ? "Unlock Layer" : "Lock Layer"}
                      className="p-1 hover:text-amber-500"
                    >
                      {layer.locked ? <Lock className="size-3 text-amber-500" /> : <Unlock className="size-3" />}
                    </button>
                    <button
                      onClick={(e) => toggleVisibility(layer, e)}
                      title={layer.visible ? "Hide Layer" : "Show Layer"}
                      className="p-1 hover:text-blue-500"
                    >
                      {layer.visible ? <Eye className="size-3" /> : <EyeOff className="size-3 text-slate-400" />}
                    </button>
                    <button
                      onClick={(e) => deleteLayer(layer, e)}
                      title="Delete Layer"
                      className="p-1 hover:text-red-500"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Penpot Artboard Resolution Presets
            </p>

            <Button
              onClick={() => createFrame("desktop")}
              variant="outline"
              className="w-full justify-start h-14 px-3 gap-x-3 border-slate-200 dark:border-slate-800 hover:border-blue-500"
            >
              <Monitor className="size-5 text-blue-500 shrink-0" />
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900 dark:text-white">Desktop SaaS Frame</p>
                <p className="text-[10px] text-slate-400">1160 x 800 px • Dark Slate Theme</p>
              </div>
            </Button>

            <Button
              onClick={() => createFrame("mobile")}
              variant="outline"
              className="w-full justify-start h-14 px-3 gap-x-3 border-slate-200 dark:border-slate-800 hover:border-blue-500"
            >
              <Smartphone className="size-5 text-emerald-500 shrink-0" />
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900 dark:text-white">Mobile Screen Artboard</p>
                <p className="text-[10px] text-slate-400">390 x 844 px • iPhone 15/16 Pro</p>
              </div>
            </Button>

            <Button
              onClick={() => createFrame("tablet")}
              variant="outline"
              className="w-full justify-start h-14 px-3 gap-x-3 border-slate-200 dark:border-slate-800 hover:border-blue-500"
            >
              <Tablet className="size-5 text-purple-500 shrink-0" />
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900 dark:text-white">Tablet Artboard Frame</p>
                <p className="text-[10px] text-slate-400">834 x 1194 px • iPad Pro</p>
              </div>
            </Button>

            <Button
              onClick={() => createFrame("social")}
              variant="outline"
              className="w-full justify-start h-14 px-3 gap-x-3 border-slate-200 dark:border-slate-800 hover:border-blue-500"
            >
              <Share2 className="size-5 text-amber-500 shrink-0" />
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900 dark:text-white">Social Marketing Banner</p>
                <p className="text-[10px] text-slate-400">1200 x 630 px • Twitter / LinkedIn</p>
              </div>
            </Button>
          </div>
        )}
      </ScrollArea>

      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
