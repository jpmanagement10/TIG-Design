"use client";

import { useState, useEffect } from "react";
import { 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  AlignJustify,
  Sliders, 
  Palette, 
  Type, 
  Square, 
  Layers, 
  Copy,
  Trash2,
  Lock,
  Eye,
  Check
} from "lucide-react";

import { Editor } from "@/features/editor/types";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Slider } from "@/components/ui/slider";

interface InspectorPanelProps {
  editor: Editor | undefined;
}

const PENPOT_COLOR_TOKENS = [
  { name: "Dark Slate", hex: "#090d16" },
  { name: "Electric Blue", hex: "#2563eb" },
  { name: "Cyan Glow", hex: "#38bdf8" },
  { name: "Obsidian Card", hex: "#040914" },
  { name: "Border Slate", hex: "#1e293b" },
  { name: "Text Muted", hex: "#94a3b8" },
  { name: "Pure White", hex: "#ffffff" },
  { name: "Amber Glow", hex: "#f59e0b" },
  { name: "Emerald Mint", hex: "#10b981" },
];

export const InspectorPanel = ({ editor }: InspectorPanelProps) => {
  const selectedObject = editor?.selectedObjects[0];
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [fillColor, setFillColor] = useState("#000000");
  const [strokeColor, setStrokeColor] = useState("#000000");
  const [strokeWidth, setStrokeWidth] = useState(0);
  const [rx, setRx] = useState(0);

  useEffect(() => {
    if (!selectedObject) return;
    setPosX(Math.round(selectedObject.left || 0));
    setPosY(Math.round(selectedObject.top || 0));
    setWidth(Math.round((selectedObject.width || 0) * (selectedObject.scaleX || 1)));
    setHeight(Math.round((selectedObject.height || 0) * (selectedObject.scaleY || 1)));
    setFillColor(selectedObject.fill as string || "#000000");
    setStrokeColor(selectedObject.stroke as string || "transparent");
    setStrokeWidth(selectedObject.strokeWidth || 0);
    setRx((selectedObject as any).rx || 0);
  }, [selectedObject]);

  if (!selectedObject) {
    return (
      <aside className="w-72 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col p-4 text-xs text-slate-400">
        <div className="flex items-center gap-x-2 font-bold text-slate-700 dark:text-slate-200 mb-4">
          <Sliders className="size-4 text-blue-500" />
          <span>Penpot Design Inspector</span>
        </div>
        <div className="my-auto text-center space-y-2">
          <Square className="size-8 text-slate-300 dark:text-slate-700 mx-auto" />
          <p className="font-medium">No Element Selected</p>
          <p className="text-[11px] text-slate-400">Click any canvas layer or artboard to inspect and edit design properties.</p>
        </div>
      </aside>
    );
  }

  const handleGeometryChange = (field: "x" | "y" | "w" | "h" | "rx", val: number) => {
    if (!selectedObject || !editor?.canvas) return;
    if (field === "x") {
      selectedObject.set("left", val);
      setPosX(val);
    } else if (field === "y") {
      selectedObject.set("top", val);
      setPosY(val);
    } else if (field === "w") {
      selectedObject.set("width", val / (selectedObject.scaleX || 1));
      setWidth(val);
    } else if (field === "h") {
      selectedObject.set("height", val / (selectedObject.scaleY || 1));
      setHeight(val);
    } else if (field === "rx") {
      selectedObject.set("rx" as any, val);
      selectedObject.set("ry" as any, val);
      setRx(val);
    }
    selectedObject.setCoords();
    editor.canvas.renderAll();
  };

  const applyFillColor = (hex: string) => {
    if (!selectedObject || !editor?.canvas) return;
    selectedObject.set("fill", hex);
    setFillColor(hex);
    editor.canvas.renderAll();
  };

  const applyStrokeColor = (hex: string) => {
    if (!selectedObject || !editor?.canvas) return;
    selectedObject.set("stroke", hex);
    setStrokeColor(hex);
    editor.canvas.renderAll();
  };

  return (
    <aside className="w-72 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col z-30 shadow-sm text-xs">
      <div className="p-3 border-b bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
        <div className="flex items-center gap-x-2 font-bold text-slate-800 dark:text-slate-100">
          <Sliders className="size-4 text-blue-500" />
          <span className="capitalize">{selectedObject.type || "Layer"} Properties</span>
        </div>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => editor?.delete()}
          className="size-7 text-slate-400 hover:text-red-500"
          title="Delete Layer"
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>

      <ScrollArea className="flex-1 p-3 space-y-4">
        {/* Alignments Bar */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Canvas Alignment</span>
          <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-800/60 p-1 rounded-lg">
            <button onClick={() => editor?.bringForward()} title="Align Left" className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300">
              <AlignLeft className="size-3.5" />
            </button>
            <button onClick={() => editor?.changeOpacity(0.8)} title="Align Center" className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300">
              <AlignCenter className="size-3.5" />
            </button>
            <button onClick={() => editor?.changeOpacity(1)} title="Align Right" className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300">
              <AlignRight className="size-3.5" />
            </button>
            <button onClick={() => editor?.sendBackwards()} title="Align Justify" className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300">
              <AlignJustify className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Geometry & Size */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Position & Size</span>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-x-2 bg-slate-50 dark:bg-slate-950 p-1.5 rounded border border-slate-200 dark:border-slate-800">
              <label htmlFor="inspector-pos-x" className="text-[10px] font-bold text-slate-400 w-3 cursor-pointer">X</label>
              <input
                id="inspector-pos-x"
                name="inspectorPosX"
                aria-label="Position X"
                type="number"
                value={posX}
                onChange={(e) => handleGeometryChange("x", Number(e.target.value))}
                className="w-full bg-transparent border-none text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-x-2 bg-slate-50 dark:bg-slate-950 p-1.5 rounded border border-slate-200 dark:border-slate-800">
              <label htmlFor="inspector-pos-y" className="text-[10px] font-bold text-slate-400 w-3 cursor-pointer">Y</label>
              <input
                id="inspector-pos-y"
                name="inspectorPosY"
                aria-label="Position Y"
                type="number"
                value={posY}
                onChange={(e) => handleGeometryChange("y", Number(e.target.value))}
                className="w-full bg-transparent border-none text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-x-2 bg-slate-50 dark:bg-slate-950 p-1.5 rounded border border-slate-200 dark:border-slate-800">
              <label htmlFor="inspector-width" className="text-[10px] font-bold text-slate-400 w-3 cursor-pointer">W</label>
              <input
                id="inspector-width"
                name="inspectorWidth"
                aria-label="Width W"
                type="number"
                value={width}
                onChange={(e) => handleGeometryChange("w", Number(e.target.value))}
                className="w-full bg-transparent border-none text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-x-2 bg-slate-50 dark:bg-slate-950 p-1.5 rounded border border-slate-200 dark:border-slate-800">
              <label htmlFor="inspector-height" className="text-[10px] font-bold text-slate-400 w-3 cursor-pointer">H</label>
              <input
                id="inspector-height"
                name="inspectorHeight"
                aria-label="Height H"
                type="number"
                value={height}
                onChange={(e) => handleGeometryChange("h", Number(e.target.value))}
                className="w-full bg-transparent border-none text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Penpot Color Design Tokens */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Fill Color Tokens</span>
            <span className="text-[10px] font-mono text-slate-500 uppercase">{fillColor}</span>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {PENPOT_COLOR_TOKENS.map((token) => (
              <button
                key={token.hex}
                onClick={() => applyFillColor(token.hex)}
                style={{ backgroundColor: token.hex }}
                className={cn(
                  "size-8 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center transition hover:scale-105",
                  fillColor.toLowerCase() === token.hex.toLowerCase() && "ring-2 ring-blue-500"
                )}
                title={token.name}
              >
                {fillColor.toLowerCase() === token.hex.toLowerCase() && (
                  <Check className={cn("size-3.5", token.hex === "#ffffff" ? "text-slate-900" : "text-white")} />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Stroke / Border Style */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Stroke Border</span>
            <span className="text-[10px] font-mono text-slate-500">{strokeWidth}px</span>
          </div>

          <div className="flex items-center gap-x-2">
            <input
              id="inspector-stroke-color"
              name="inspectorStrokeColor"
              aria-label="Stroke color"
              type="color"
              value={strokeColor !== "transparent" ? strokeColor : "#1e293b"}
              onChange={(e) => applyStrokeColor(e.target.value)}
              className="size-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
            />
            <Slider
              value={[strokeWidth]}
              onValueChange={(val) => {
                setStrokeWidth(val[0]);
                editor?.changeStrokeWidth(val[0]);
              }}
              min={0}
              max={10}
              step={1}
              className="flex-1"
            />
          </div>
        </div>
      </ScrollArea>
    </aside>
  );
};
