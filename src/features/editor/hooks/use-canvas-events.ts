import { Canvas, FabricObject, Point } from "fabric";
import { useEffect } from "react";

interface UseCanvasEventsProps {
  save: () => void;
  canvas: Canvas | null;
  setSelectedObjects: (objects: FabricObject[]) => void;
  clearSelectionCallback?: () => void;
};

export const useCanvasEvents = ({
  save,
  canvas,
  setSelectedObjects,
  clearSelectionCallback,
}: UseCanvasEventsProps) => {
  useEffect(() => {
    if (canvas) {
      canvas.on("object:added", () => save());
      canvas.on("object:removed", () => save());
      canvas.on("object:modified", () => save());
      canvas.on("selection:created", (e) => {
        setSelectedObjects(e.selected || []);
      });
      canvas.on("selection:updated", (e) => {
        setSelectedObjects(e.selected || []);
      });
      canvas.on("selection:cleared", () => {
        setSelectedObjects([]);
        clearSelectionCallback?.();
      });
      let isDragging = false;
      let lastPosX = 0;
      let lastPosY = 0;

      canvas.on("mouse:wheel", (opt: any) => {
        const delta = opt.e.deltaY;
        let zoom = canvas.getZoom();

        if (opt.e.ctrlKey || opt.e.metaKey) {
          zoom *= 0.999 ** delta;
          if (zoom > 64) zoom = 64;
          if (zoom < 0.01) zoom = 0.01;
          canvas.zoomToPoint(new Point(opt.e.offsetX, opt.e.offsetY), zoom);
        } else {
          const vpt = canvas.viewportTransform;
          if (vpt) {
            vpt[4] -= opt.e.deltaX || 0;
            vpt[5] -= opt.e.deltaY || 0;
            canvas.requestRenderAll();
          }
        }
        opt.e.preventDefault();
        opt.e.stopPropagation();
      });

      canvas.on("mouse:down", (opt: any) => {
        const evt = opt.e;
        if (evt.button === 1 || evt.spaceKey || evt.altKey) {
          isDragging = true;
          canvas.selection = false;
          lastPosX = evt.clientX;
          lastPosY = evt.clientY;
        }
      });

      canvas.on("mouse:move", (opt: any) => {
        if (isDragging) {
          const e = opt.e;
          const vpt = canvas.viewportTransform;
          if (vpt) {
            vpt[4] += e.clientX - lastPosX;
            vpt[5] += e.clientY - lastPosY;
            canvas.requestRenderAll();
            lastPosX = e.clientX;
            lastPosY = e.clientY;
          }
        }
      });

      canvas.on("mouse:up", () => {
        if (isDragging) {
          canvas.setViewportTransform(canvas.viewportTransform!);
          isDragging = false;
          canvas.selection = true;
        }
      });
    }

    return () => {
      if (canvas) {
        canvas.off("object:added");
        canvas.off("object:removed");
        canvas.off("object:modified");
        canvas.off("selection:created");
        canvas.off("selection:updated");
        canvas.off("selection:cleared");
        canvas.off("mouse:wheel");
        canvas.off("mouse:down");
        canvas.off("mouse:move");
        canvas.off("mouse:up");
      }
    };
  },
  [
    save,
    canvas,
    clearSelectionCallback,
    setSelectedObjects // No need for this, this is from setState
  ]);
};
