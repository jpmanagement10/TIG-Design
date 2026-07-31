"use client";

import { useState } from "react";
import { 
  MousePointer2, 
  Hand, 
  Scaling, 
  Frame, 
  Columns, 
  Crop, 
  Square, 
  Minus, 
  ArrowUpRight, 
  Circle, 
  Diamond, 
  Star, 
  Image as ImageIcon, 
  PenTool, 
  Pencil, 
  Type, 
  LayoutGrid, 
  Sparkles, 
  Code2, 
  Layers, 
  ChevronDown, 
  Check,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignVerticalSpaceAround,
  AlignHorizontalSpaceAround,
  Combine,
  Group,
  Ungroup,
  Lock,
  Unlock,
  Eye,
  MessageSquare
} from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { cn } from "@/lib/utils";
import { Hint } from "@/components/hint";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface CanvasDockProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
  onOpenCodeModal?: () => void;
}

export const CanvasDock = ({
  editor,
  activeTool,
  onChangeActiveTool,
  onOpenCodeModal,
}: CanvasDockProps) => {
  const [pointerMode, setPointerMode] = useState<"move" | "hand" | "scale">("move");
  const [frameMode, setFrameMode] = useState<"frame" | "section" | "slice">("frame");
  const [shapeMode, setShapeMode] = useState<"rectangle" | "line" | "arrow" | "ellipse" | "polygon" | "star">("rectangle");
  const [drawTool, setDrawTool] = useState<"pen" | "pencil">("pen");
  const [textMode, setTextMode] = useState<"text" | "path">("text");

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#1e1e1e]/95 text-white border border-white/10 rounded-2xl shadow-2xl backdrop-blur-xl px-2.5 py-1.5 flex items-center gap-1 transition-all duration-200 hover:border-white/20 select-none">
      
      {/* 1. Pointer / Move Dropdown */}
      <DropdownMenu modal={false}>
        <div className={cn(
          "flex items-center rounded-xl transition-all",
          activeTool === "select" ? "bg-blue-600 text-white" : "hover:bg-white/10 text-white/80"
        )}>
          <button
            onClick={() => {
              onChangeActiveTool("select");
              editor?.disableDrawingMode();
            }}
            className="p-2 flex items-center gap-1.5 text-xs font-medium"
          >
            {pointerMode === "move" && <MousePointer2 className="size-4" />}
            {pointerMode === "hand" && <Hand className="size-4" />}
            {pointerMode === "scale" && <Scaling className="size-4" />}
          </button>
          <DropdownMenuTrigger asChild>
            <button className="pr-1.5 py-2 text-white/70 hover:text-white">
              <ChevronDown className="size-3" />
            </button>
          </DropdownMenuTrigger>
        </div>
        <DropdownMenuContent align="start" side="top" className="min-w-44 bg-[#252525] text-white border-white/10 shadow-xl">
          <DropdownMenuItem
            onClick={() => {
              setPointerMode("move");
              onChangeActiveTool("select");
              editor?.disableDrawingMode();
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {pointerMode === "move" && <Check className="size-3.5 text-blue-400" />}
              <MousePointer2 className="size-4 ml-1" />
              <span>Move</span>
            </div>
            <span className="text-xs text-white/40 font-mono">V</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setPointerMode("hand");
              onChangeActiveTool("hand");
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {pointerMode === "hand" && <Check className="size-3.5 text-blue-400" />}
              <Hand className="size-4 ml-1" />
              <span>Hand tool</span>
            </div>
            <span className="text-xs text-white/40 font-mono">H</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setPointerMode("scale");
              onChangeActiveTool("scale");
              editor?.scaleSelectedObjects(1.2);
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {pointerMode === "scale" && <Check className="size-3.5 text-blue-400" />}
              <Scaling className="size-4 ml-1" />
              <span>Scale Proportional</span>
            </div>
            <span className="text-xs text-white/40 font-mono">K</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* 2. Frame / Layout Dropdown */}
      <DropdownMenu modal={false}>
        <div className="flex items-center rounded-xl hover:bg-white/10 text-white/80 transition-all">
          <button
            onClick={() => {
              editor?.addFrame("desktop");
              onChangeActiveTool("frame");
            }}
            className="p-2 flex items-center gap-1.5 text-xs font-medium"
          >
            {frameMode === "frame" && <Frame className="size-4" />}
            {frameMode === "section" && <Columns className="size-4" />}
            {frameMode === "slice" && <Crop className="size-4" />}
          </button>
          <DropdownMenuTrigger asChild>
            <button className="pr-1.5 py-2 text-white/70 hover:text-white">
              <ChevronDown className="size-3" />
            </button>
          </DropdownMenuTrigger>
        </div>
        <DropdownMenuContent align="start" side="top" className="min-w-48 bg-[#252525] text-white border-white/10 shadow-xl">
          <DropdownMenuItem
            onClick={() => {
              setFrameMode("frame");
              editor?.addFrame("desktop");
              onChangeActiveTool("frame");
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {frameMode === "frame" && <Check className="size-3.5 text-blue-400" />}
              <Frame className="size-4 ml-1" />
              <span>Desktop Frame</span>
            </div>
            <span className="text-xs text-white/40 font-mono">F</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setFrameMode("frame");
              editor?.addFrame("mobile");
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              <Frame className="size-4 ml-1" />
              <span>Mobile Frame</span>
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setFrameMode("section");
              onChangeActiveTool("sections");
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {frameMode === "section" && <Check className="size-3.5 text-blue-400" />}
              <Columns className="size-4 ml-1" />
              <span>Section</span>
            </div>
            <span className="text-xs text-white/40 font-mono">Shift+S</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setFrameMode("slice");
              editor?.addSliceRegion();
              onChangeActiveTool("slice");
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {frameMode === "slice" && <Check className="size-3.5 text-blue-400" />}
              <Crop className="size-4 ml-1" />
              <span>Slice Region</span>
            </div>
            <span className="text-xs text-white/40 font-mono">S</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* 3. Shape Elements Dropdown */}
      <DropdownMenu modal={false}>
        <div className={cn(
          "flex items-center rounded-xl transition-all",
          activeTool === "shapes" ? "bg-blue-600 text-white" : "hover:bg-white/10 text-white/80"
        )}>
          <button
            onClick={() => {
              editor?.addRectangle();
              onChangeActiveTool("shapes");
            }}
            className="p-2 flex items-center gap-1.5 text-xs font-medium"
          >
            {shapeMode === "rectangle" && <Square className="size-4" />}
            {shapeMode === "line" && <Minus className="size-4" />}
            {shapeMode === "arrow" && <ArrowUpRight className="size-4" />}
            {shapeMode === "ellipse" && <Circle className="size-4" />}
            {shapeMode === "polygon" && <Diamond className="size-4" />}
            {shapeMode === "star" && <Star className="size-4" />}
          </button>
          <DropdownMenuTrigger asChild>
            <button className="pr-1.5 py-2 text-white/70 hover:text-white">
              <ChevronDown className="size-3" />
            </button>
          </DropdownMenuTrigger>
        </div>
        <DropdownMenuContent align="start" side="top" className="min-w-52 bg-[#252525] text-white border-white/10 shadow-xl">
          <DropdownMenuItem
            onClick={() => {
              setShapeMode("rectangle");
              editor?.addRectangle();
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {shapeMode === "rectangle" && <Check className="size-3.5 text-blue-400" />}
              <Square className="size-4 ml-1" />
              <span>Rectangle</span>
            </div>
            <span className="text-xs text-white/40 font-mono">R</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setShapeMode("line");
              editor?.addSoftRectangle();
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {shapeMode === "line" && <Check className="size-3.5 text-blue-400" />}
              <Minus className="size-4 ml-1" />
              <span>Line</span>
            </div>
            <span className="text-xs text-white/40 font-mono">L</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setShapeMode("arrow");
              editor?.addArrow("straight");
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {shapeMode === "arrow" && <Check className="size-3.5 text-blue-400" />}
              <ArrowUpRight className="size-4 ml-1" />
              <span>Arrow</span>
            </div>
            <span className="text-xs text-white/40 font-mono">Shift+L</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setShapeMode("ellipse");
              editor?.addCircle();
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {shapeMode === "ellipse" && <Check className="size-3.5 text-blue-400" />}
              <Circle className="size-4 ml-1" />
              <span>Ellipse</span>
            </div>
            <span className="text-xs text-white/40 font-mono">O</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setShapeMode("polygon");
              editor?.addPolygon(6);
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {shapeMode === "polygon" && <Check className="size-3.5 text-blue-400" />}
              <Diamond className="size-4 ml-1" />
              <span>Polygon (Hexagon)</span>
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setShapeMode("star");
              editor?.addStar(5);
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {shapeMode === "star" && <Check className="size-3.5 text-blue-400" />}
              <Star className="size-4 ml-1" />
              <span>Star</span>
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => onChangeActiveTool("images")}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              <ImageIcon className="size-4 ml-1" />
              <span>Image / Video...</span>
            </div>
            <span className="text-xs text-white/40 font-mono">Ctrl+Shift+K</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* 4. Drawing / Pen Dropdown */}
      <DropdownMenu modal={false}>
        <div className={cn(
          "flex items-center rounded-xl transition-all",
          activeTool === "draw" ? "bg-blue-600 text-white" : "hover:bg-white/10 text-white/80"
        )}>
          <button
            onClick={() => {
              onChangeActiveTool("draw");
              editor?.enableDrawingMode();
            }}
            className="p-2 flex items-center gap-1.5 text-xs font-medium"
          >
            {drawTool === "pen" && <PenTool className="size-4" />}
            {drawTool === "pencil" && <Pencil className="size-4" />}
          </button>
          <DropdownMenuTrigger asChild>
            <button className="pr-1.5 py-2 text-white/70 hover:text-white">
              <ChevronDown className="size-3" />
            </button>
          </DropdownMenuTrigger>
        </div>
        <DropdownMenuContent align="start" side="top" className="min-w-44 bg-[#252525] text-white border-white/10 shadow-xl">
          <DropdownMenuItem
            onClick={() => {
              setDrawTool("pen");
              onChangeActiveTool("draw");
              editor?.enableDrawingMode();
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {drawTool === "pen" && <Check className="size-3.5 text-blue-400" />}
              <PenTool className="size-4 ml-1" />
              <span>Pen (Bezier)</span>
            </div>
            <span className="text-xs text-white/40 font-mono">P</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setDrawTool("pencil");
              onChangeActiveTool("draw");
              editor?.enableDrawingMode();
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {drawTool === "pencil" && <Check className="size-3.5 text-blue-400" />}
              <Pencil className="size-4 ml-1" />
              <span>Pencil Freehand</span>
            </div>
            <span className="text-xs text-white/40 font-mono">Shift+P</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* 5. Typography Dropdown */}
      <DropdownMenu modal={false}>
        <div className={cn(
          "flex items-center rounded-xl transition-all",
          activeTool === "text" ? "bg-blue-600 text-white" : "hover:bg-white/10 text-white/80"
        )}>
          <button
            onClick={() => {
              editor?.addText("New Text Block");
              onChangeActiveTool("text");
            }}
            className="p-2 flex items-center gap-1.5 text-xs font-medium"
          >
            <Type className="size-4" />
          </button>
          <DropdownMenuTrigger asChild>
            <button className="pr-1.5 py-2 text-white/70 hover:text-white">
              <ChevronDown className="size-3" />
            </button>
          </DropdownMenuTrigger>
        </div>
        <DropdownMenuContent align="start" side="top" className="min-w-44 bg-[#252525] text-white border-white/10 shadow-xl">
          <DropdownMenuItem
            onClick={() => {
              setTextMode("text");
              editor?.addText("Heading Text");
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {textMode === "text" && <Check className="size-3.5 text-blue-400" />}
              <Type className="size-4 ml-1" />
              <span>Text</span>
            </div>
            <span className="text-xs text-white/40 font-mono">T</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setTextMode("path");
              editor?.addTextOnPath("Text on Path");
            }}
            className="flex items-center justify-between cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
          >
            <div className="flex items-center gap-2">
              {textMode === "path" && <Check className="size-3.5 text-blue-400" />}
              <Type className="size-4 ml-1" />
              <span>Text on Path</span>
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* 6. Boolean Operations Dropdown */}
      <DropdownMenu modal={false}>
        <Hint label="Boolean Vector Operations" side="top" sideOffset={12}>
          <DropdownMenuTrigger asChild>
            <button className="p-2 rounded-xl hover:bg-white/10 text-white/80 hover:text-white transition-all">
              <Combine className="size-4 text-purple-400" />
            </button>
          </DropdownMenuTrigger>
        </Hint>
        <DropdownMenuContent align="center" side="top" className="min-w-44 bg-[#252525] text-white border-white/10 shadow-xl">
          <DropdownMenuItem onClick={() => editor?.performBooleanOperation("union")} className="cursor-pointer hover:bg-white/10">
            <span>Union Combine</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor?.performBooleanOperation("subtract")} className="cursor-pointer hover:bg-white/10">
            <span>Subtract Path</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor?.performBooleanOperation("intersect")} className="cursor-pointer hover:bg-white/10">
            <span>Intersect Region</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor?.performBooleanOperation("exclude")} className="cursor-pointer hover:bg-white/10">
            <span>Exclude Overlap</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-white/10" />
          <DropdownMenuItem onClick={() => editor?.groupSelected()} className="flex justify-between cursor-pointer hover:bg-white/10">
            <div className="flex items-center gap-2"><Group className="size-4" /><span>Group</span></div>
            <span className="text-xs text-white/40">Ctrl+G</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor?.ungroupSelected()} className="flex justify-between cursor-pointer hover:bg-white/10">
            <div className="flex items-center gap-2"><Ungroup className="size-4" /><span>Ungroup</span></div>
            <span className="text-xs text-white/40">Ctrl+Shift+G</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* 7. Alignment Controls Dropdown */}
      <DropdownMenu modal={false}>
        <Hint label="Alignment & Spacing" side="top" sideOffset={12}>
          <DropdownMenuTrigger asChild>
            <button className="p-2 rounded-xl hover:bg-white/10 text-white/80 hover:text-white transition-all">
              <AlignCenter className="size-4 text-cyan-400" />
            </button>
          </DropdownMenuTrigger>
        </Hint>
        <DropdownMenuContent align="center" side="top" className="min-w-44 bg-[#252525] text-white border-white/10 shadow-xl">
          <DropdownMenuItem onClick={() => editor?.alignSelectedObjects("left")} className="flex items-center gap-2 cursor-pointer hover:bg-white/10">
            <AlignLeft className="size-4" /><span>Align Left</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor?.alignSelectedObjects("center")} className="flex items-center gap-2 cursor-pointer hover:bg-white/10">
            <AlignCenter className="size-4" /><span>Align Center</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor?.alignSelectedObjects("right")} className="flex items-center gap-2 cursor-pointer hover:bg-white/10">
            <AlignRight className="size-4" /><span>Align Right</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-white/10" />
          <DropdownMenuItem onClick={() => editor?.alignSelectedObjects("distribute-h")} className="flex items-center gap-2 cursor-pointer hover:bg-white/10">
            <AlignHorizontalSpaceAround className="size-4" /><span>Distribute Horizontal</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor?.alignSelectedObjects("distribute-v")} className="flex items-center gap-2 cursor-pointer hover:bg-white/10">
            <AlignVerticalSpaceAround className="size-4" /><span>Distribute Vertical</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="w-[1px] h-6 bg-white/15 mx-1" />

      {/* 8. Component Catalog Tool */}
      <Hint label="Templates & Components" side="top" sideOffset={12}>
        <button
          onClick={() => onChangeActiveTool("templates")}
          className={cn(
            "p-2 rounded-xl transition-all text-white/80 hover:text-white hover:bg-white/10",
            activeTool === "templates" && "bg-blue-600 text-white"
          )}
        >
          <LayoutGrid className="size-4" />
        </button>
      </Hint>

      {/* 9. AI Design Assistant */}
      <Hint label="AI Design Assistant" side="top" sideOffset={12}>
        <button
          onClick={() => onChangeActiveTool("ai")}
          className={cn(
            "p-2 rounded-xl transition-all text-white/80 hover:text-white hover:bg-white/10",
            activeTool === "ai" && "bg-blue-600 text-white"
          )}
        >
          <Sparkles className="size-4 text-amber-400" />
        </button>
      </Hint>

      {/* 10. Comments & Prototype mode */}
      <Hint label="Comments & Collaboration" side="top" sideOffset={12}>
        <button
          onClick={() => onChangeActiveTool("comments")}
          className={cn(
            "p-2 rounded-xl transition-all text-white/80 hover:text-white hover:bg-white/10",
            activeTool === "comments" && "bg-blue-600 text-white"
          )}
        >
          <MessageSquare className="size-4 text-rose-400" />
        </button>
      </Hint>

      {/* 11. Code Mode / Inspect Handoff */}
      <Hint label="Inspect / Dev Mode Code Handoff" side="top" sideOffset={12}>
        <button
          onClick={() => {
            onChangeActiveTool("co-design");
            onOpenCodeModal?.();
          }}
          className={cn(
            "p-2 rounded-xl transition-all text-white/80 hover:text-white hover:bg-white/10",
            activeTool === "co-design" && "bg-blue-600 text-white"
          )}
        >
          <Code2 className="size-4 text-emerald-400" />
        </button>
      </Hint>

    </div>
  );
};
