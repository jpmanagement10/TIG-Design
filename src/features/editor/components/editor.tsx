"use client";

import { fabric } from "fabric";
import debounce from "lodash.debounce";
import { useCallback, useEffect, useRef, useState } from "react";

if (fabric && (fabric as any).Text && (fabric as any).Text.prototype) {
  (fabric as any).Text.prototype._setTextStyles = function (ctx: any, charStyle: any, forMeasuring: any) {
    ctx.textBaseline = "alphabetic";
    if (this.path) {
      switch (this.pathAlign) {
        case "center":
          ctx.textBaseline = "middle";
          break;
        case "ascender":
          ctx.textBaseline = "top";
          break;
        case "descender":
          ctx.textBaseline = "bottom";
          break;
      }
    }
    ctx.font = this._getFontDeclaration(charStyle, forMeasuring);
  };
}

import { ResponseType } from "@/features/projects/api/use-get-project";
import { useUpdateProject } from "@/features/projects/api/use-update-project";
import { DesignBriefDTO } from "@/features/wizard/types";

import { 
  ActiveTool, 
  selectionDependentTools
} from "@/features/editor/types";
import { Navbar } from "@/features/editor/components/navbar";
import { Footer } from "@/features/editor/components/footer";
import { useEditor } from "@/features/editor/hooks/use-editor";
import { Sidebar } from "@/features/editor/components/sidebar";
import { Toolbar } from "@/features/editor/components/toolbar";
import { CanvasDock } from "@/features/editor/components/canvas-dock";
import { ShapeSidebar } from "@/features/editor/components/shape-sidebar";
import { FillColorSidebar } from "@/features/editor/components/fill-color-sidebar";
import { StrokeColorSidebar } from "@/features/editor/components/stroke-color-sidebar";
import { StrokeWidthSidebar } from "@/features/editor/components/stroke-width-sidebar";
import { OpacitySidebar } from "@/features/editor/components/opacity-sidebar";
import { TextSidebar } from "@/features/editor/components/text-sidebar";
import { FontSidebar } from "@/features/editor/components/font-sidebar";
import { ImageSidebar } from "@/features/editor/components/image-sidebar";
import { FilterSidebar } from "@/features/editor/components/filter-sidebar";
import { DrawSidebar } from "@/features/editor/components/draw-sidebar";
import { AiSidebar } from "@/features/editor/components/ai-sidebar";
import { TemplateSidebar } from "@/features/editor/components/template-sidebar";
import { RemoveBgSidebar } from "@/features/editor/components/remove-bg-sidebar";
import { SettingsSidebar } from "@/features/editor/components/settings-sidebar";
import { SectionsSidebar } from "@/features/editor/components/sections-sidebar";
import { InspectorPanel } from "@/features/editor/components/inspector-panel";
import { CoDesignSidebar } from "@/features/editor/components/co-design-sidebar";
import { CommentsSidebar } from "@/features/editor/components/comments-sidebar";
import { CodeExportModal } from "@/features/editor/components/code-export-modal";
import { useCollaboration } from "@/features/collaboration/hooks/use-collaboration";
import { MultiplayerCursors } from "@/features/editor/components/multiplayer-cursors";
import { Loader, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EditorProps {
  initialData: ResponseType["data"];
  /** Optional: Design brief passed from the wizard context */
  brief?: DesignBriefDTO | null;
};

const STATUS_LABELS: Record<string, string> = {
  UNINITIALIZED: "Booting Tig Design engine...",
  BOOTING: "Configuring layout compiler context...",
  CANVAS_CREATED: "Allocating Fabric vector canvas...",
  WORKSPACE_REGISTERED: "Registering canvas clipping workspace...",
  VIEWPORT_INITIALIZED: "Initializing auto-resize observers...",
  PROJECT_LOADING: "Loading semantic project document...",
  PROJECT_VALIDATING: "Auditing layout constraints and schemas...",
  PROJECT_REPAIRING: "Synthesizing and self-correcting alignment frames...",
  PROJECT_RENDERING: "Rendering responsive layout vector structures...",
  RECOVERING: "Recovering draft snapshot from previous session...",
  ERROR: "Initialization failed. Please check project JSON or retry.",
};

export const Editor = ({ initialData }: EditorProps) => {
  const { mutate } = useUpdateProject(initialData.id);
  const { cursors } = useCollaboration({ projectId: initialData?.id || "default" });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSave = useCallback(
    debounce(
      (values: { 
        json: string,
        height: number,
        width: number,
      }) => {
        mutate(values);
    },
    500
  ), [mutate]);

  useEffect(() => {
    return () => {
      debouncedSave.cancel();
    };
  }, [debouncedSave]);

  const [activeTool, setActiveTool] = useState<ActiveTool>("select");
  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);

  const onClearSelection = useCallback(() => {
    if (selectionDependentTools.includes(activeTool)) {
      setActiveTool("select");
    }
  }, [activeTool]);

  const { init, editor, status } = useEditor({
    defaultState: initialData.json,
    defaultWidth: initialData.width,
    defaultHeight: initialData.height,
    clearSelectionCallback: onClearSelection,
    saveCallback: debouncedSave,
    projectId: initialData.id,
  });

  // Listen for AI generation completion refresh events to load new layout onto canvas
  useEffect(() => {
    const handleRefresh = async () => {
      try {
        const res = await fetch(`/api/projects/${initialData.id}`);
        if (res.ok) {
          const { data } = await res.json();
          if (data?.json && editor) {
            editor.loadJson(data.json);
          }
        }
      } catch (err) {
        console.error("Failed to refresh canvas:", err);
      }
    };

    window.addEventListener("tig:canvas:refresh", handleRefresh);
    return () => {
      window.removeEventListener("tig:canvas:refresh", handleRefresh);
    };
  }, [initialData.id, editor]);

  const onChangeActiveTool = useCallback((tool: ActiveTool) => {
    if (tool === "draw") {
      editor?.enableDrawingMode();
    }

    if (activeTool === "draw") {
      editor?.disableDrawingMode();
    }

    if (tool === activeTool) {
      return setActiveTool("select");
    }
    
    setActiveTool(tool);
  }, [activeTool, editor]);

  const canvasRef = useRef(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasInstanceRef = useRef<fabric.Canvas | null>(null);

  useEffect(() => {
    if (canvasInstanceRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      controlsAboveOverlay: true,
      preserveObjectStacking: true,
    });

    canvasInstanceRef.current = canvas;

    init({
      initialCanvas: canvas,
      initialContainer: containerRef.current!,
    });

    return () => {
      canvas.dispose();
      canvasInstanceRef.current = null;
    };
  }, [init]);

  return (
    <div className="h-full w-full flex flex-col relative overflow-hidden">
      {status !== "READY" && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-900 text-white gap-y-6">
          <div className="flex flex-col items-center justify-center gap-y-4 max-w-md text-center p-6 bg-slate-800/50 rounded-2xl border border-slate-700/50 backdrop-blur-md">
            {status === "ERROR" ? (
              <TriangleAlert className="size-12 text-rose-500 animate-bounce" />
            ) : (
              <Loader className="size-12 text-blue-500 animate-spin" />
            )}
            <h2 className="text-xl font-bold tracking-tight">
              {status === "ERROR" ? "Editor Initialization Failure" : "Initializing Design OS"}
            </h2>
            <p className="text-slate-400 text-sm">
              {STATUS_LABELS[status] || "Initializing editor..."}
            </p>
            {status === "ERROR" && (
              <Button
                onClick={() => {
                  if (typeof window !== "undefined") {
                    localStorage.removeItem(`project_draft_${initialData.id}`);
                    window.location.reload();
                  }
                }}
                className="mt-2 bg-blue-600 hover:bg-blue-500 text-white"
              >
                Reset Cache & Reload
              </Button>
            )}
          </div>
        </div>
      )}

      <Navbar
        id={initialData.id}
        editor={editor}
        activeTool={activeTool}
        onChangeActiveTool={onChangeActiveTool}
      />
      <div className="absolute h-[calc(100%-68px)] w-full top-[68px] flex">
        <Sidebar
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <ShapeSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <FillColorSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <StrokeColorSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <StrokeWidthSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <OpacitySidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <TextSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <FontSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <ImageSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <TemplateSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <FilterSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <AiSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <CoDesignSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
          projectId={initialData?.id}
        />
        <CommentsSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
          projectId={initialData?.id}
        />
        <SectionsSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <RemoveBgSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <DrawSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <SettingsSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <main className="bg-muted flex-1 overflow-auto relative flex flex-col">
          <Toolbar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
            key={editor?.selectedObjects?.map((o) => `${o.type}-${o.left}-${o.top}-${o.width}-${o.height}`).join(",") || "no-selection"}
          />
          <div className="flex-1 h-[calc(100%-124px)] bg-muted relative" ref={containerRef}>
            <canvas ref={canvasRef} />
            <MultiplayerCursors cursors={cursors} />
            <CanvasDock
              editor={editor}
              activeTool={activeTool}
              onChangeActiveTool={onChangeActiveTool}
              onOpenCodeModal={() => setIsCodeModalOpen(true)}
            />
          </div>
          <Footer editor={editor} />
        </main>
        <InspectorPanel editor={editor} />
      </div>

      <CodeExportModal
        open={isCodeModalOpen}
        onOpenChange={setIsCodeModalOpen}
        editor={editor}
      />
    </div>
  );
};
