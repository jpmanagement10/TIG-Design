import { fabric } from "fabric";
import { useEffect, useRef } from "react";

import { JSON_KEYS } from "@/features/editor/types";

const util = fabric.util as any;
if (fabric && util && !util.stylesToArray.__patched) {
  const originalStylesToArray = util.stylesToArray;
  util.stylesToArray = function (styles: any, text: string) {
    return originalStylesToArray(styles || {}, text || "");
  };
  util.stylesToArray.__patched = true;
}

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

import { EditorStatus } from "@/features/editor/types";

interface UseLoadStateProps {
  autoZoom: () => void;
  canvas: fabric.Canvas | null;
  initialState: React.MutableRefObject<string | undefined>;
  canvasHistory: React.MutableRefObject<string[]>;
  setHistoryIndex: React.Dispatch<React.SetStateAction<number>>;
  skipSave: React.MutableRefObject<boolean>;
  projectId?: string;
  setStatus?: (status: EditorStatus) => void;
};

export const useLoadState = ({
  canvas,
  autoZoom,
  initialState,
  canvasHistory,
  setHistoryIndex,
  skipSave,
  projectId,
  setStatus,
}: UseLoadStateProps) => {
  const initialized = useRef(false);

  useEffect(() => {
    if (!canvas) return;

    if (initialized.current) return;

    if (!initialState?.current) {
      setStatus?.("READY");
      initialized.current = true;
      return;
    }

    setStatus?.("PROJECT_LOADING");
    let dataJson = initialState.current;
    if (projectId) {
      try {
        const localDraft = localStorage.getItem(`project_draft_${projectId}`);
        if (localDraft) {
          dataJson = localDraft;
          setStatus?.("RECOVERING");
        }
      } catch (e) {
        console.error("Error loading local draft snapshot:", e);
      }
    }

    try {
      setStatus?.("PROJECT_VALIDATING");
      const safeJson = dataJson && typeof dataJson === "string" && dataJson.trim().length > 0 ? dataJson : '{"objects":[]}';
      const parsedData = JSON.parse(safeJson);

      setStatus?.("PROJECT_REPAIRING");
      let objects = Array.isArray(parsedData.objects) ? parsedData.objects : [];
      const hasWorkspace = objects.some((obj: any) => obj.name === "clip");
      if (!hasWorkspace) {
        const maxW = objects.length > 0 ? Math.max(...objects.map((o: any) => (o.left || 0) + (o.width || 0)), 1440) : 1440;
        const maxH = objects.length > 0 ? Math.max(...objects.map((o: any) => (o.top || 0) + (o.height || 0)), 900) : 900;
        const workspaceObject = {
          type: "rect",
          version: "5.3.0",
          originX: "left",
          originY: "top",
          left: 0,
          top: 0,
          width: maxW,
          height: maxH,
          fill: "#ffffff",
          shadow: {
            color: "rgba(0,0,0,0.8)",
            blur: 5,
            offsetX: 0,
            offsetY: 0
          },
          name: "clip",
          selectable: false,
          hasControls: false
        };
        objects.unshift(workspaceObject);
        parsedData.objects = objects;
      }

      setStatus?.("PROJECT_RENDERING");
      canvas.loadFromJSON(parsedData, () => {
        canvas.clipPath = undefined as any;
        let currentState = "";
        try {
          currentState = JSON.stringify(
            canvas.toJSON(JSON_KEYS),
          );
        } catch (error) {
          console.error("Error serializing loaded canvas to JSON:", error);
        }

        canvasHistory.current = [currentState];
        setHistoryIndex(0);
        autoZoom();
        skipSave.current = false;
        setStatus?.("READY");
      });
      initialized.current = true;
    } catch (e) {
      console.error("Error loading canvas JSON:", e);
      setStatus?.("ERROR");
    }
  }, [canvas, autoZoom, initialState, canvasHistory, setHistoryIndex, skipSave, projectId, setStatus]);
};
