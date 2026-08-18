import {
  ActiveSelection,
  Canvas,
  Circle,
  FabricImage,
  FabricObject,
  Group,
  Path,
  Point,
  Polygon,
  Rect,
  Shadow,
  Textbox,
  Triangle,
} from "fabric";
import { useCallback, useState, useMemo, useRef, useEffect } from "react";

import { 
  Editor, 
  FILL_COLOR,
  STROKE_WIDTH,
  STROKE_COLOR,
  CIRCLE_OPTIONS,
  DIAMOND_OPTIONS,
  TRIANGLE_OPTIONS,
  BuildEditorProps, 
  RECTANGLE_OPTIONS,
  EditorHookProps,
  STROKE_DASH_ARRAY,
  TEXT_OPTIONS,
  FONT_FAMILY,
  FONT_WEIGHT,
  FONT_SIZE,
  JSON_KEYS,
  EditorStatus,
} from "@/features/editor/types";
import { useHistory } from "@/features/editor/hooks/use-history";
import { 
  createFilter, 
  downloadFile, 
  isTextType,
  transformText
} from "@/features/editor/utils";
import { useHotkeys } from "@/features/editor/hooks/use-hotkeys";
import { useClipboard } from "@/features/editor/hooks//use-clipboard";
import { useAutoResize } from "@/features/editor/hooks/use-auto-resize";
import { useCanvasEvents } from "@/features/editor/hooks/use-canvas-events";
import { useWindowEvents } from "@/features/editor/hooks/use-window-events";
import { useLoadState } from "@/features/editor/hooks/use-load-state";
import { usePlatform } from "@/core/runtime/PlatformProvider";
import { CommandBus } from "@/core/commands/command-bus";
import { EventBus } from "@/core/events/event-bus";
import { EditorWorkspaceOS } from "@/modules/editor/editor-os-impl";

const buildEditor = ({
  save,
  undo,
  redo,
  canRedo,
  canUndo,
  autoZoom,
  copy,
  paste,
  canvas,
  fillColor,
  fontFamily,
  setFontFamily,
  setFillColor,
  commandBus,
  eventBus,
  projectId,
  strokeColor,
  setStrokeColor,
  strokeWidth,
  setStrokeWidth,
  selectedObjects,
  strokeDashArray,
  setStrokeDashArray,
}: BuildEditorProps): Editor => {
  const generateSaveOptions = (multiplier = 1) => {
    const workspace = getWorkspace() as Rect;
    const width = workspace?.width || canvas.getWidth();
    const height = workspace?.height || canvas.getHeight();
    const left = workspace?.left || 0;
    const top = workspace?.top || 0;

    return {
      name: "Image",
      format: "png" as "png" | "jpeg",
      quality: 1,
      multiplier,
      width,
      height,
      left,
      top,
    };
  };

  const savePng = (multiplier = 1) => {
    const options = generateSaveOptions(multiplier);
    options.format = "png";

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = canvas.toDataURL(options);

    downloadFile(dataUrl, "png");
    autoZoom();
  };

  const saveSvg = () => {
    const options = generateSaveOptions(1);

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = canvas.toDataURL(options);

    downloadFile(dataUrl, "svg");
    autoZoom();
  };

  const saveJpg = (multiplier = 1) => {
    const options = generateSaveOptions(multiplier);
    options.format = "jpeg";

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = canvas.toDataURL(options);

    downloadFile(dataUrl, "jpg");
    autoZoom();
  };

  const savePdf = () => {
    const options = generateSaveOptions(2);
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = canvas.toDataURL(options);

    const windowContent = `<!DOCTYPE html><html><head><title>Print PDF</title></head><body style="margin:0;display:flex;justify-content:center;align-items:center;background:#000;"><img src="${dataUrl}" style="max-width:100%;max-height:100vh;object-fit:contain;" onload="window.print();window.close();"/></body></html>`;
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(windowContent);
      printWindow.document.close();
    } else {
      downloadFile(dataUrl, "png");
    }
    autoZoom();
  };

  const saveSliceRegion = () => {
    const selected = selectedObjects[0];
    if (!selected) {
      savePng(2);
      return;
    }
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = selected.toDataURL({ format: "png", multiplier: 2 });
    downloadFile(dataUrl, "png");
    autoZoom();
  };

  const saveJson = async () => {
    let dataUrl;
    try {
      dataUrl = canvas.toObject(JSON_KEYS);
    } catch (error) {
      console.error("Error serializing canvas to JSON for saveJson:", error);
      return;
    }

    await transformText(dataUrl.objects);
    const fileString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(dataUrl, null, "\t"),
    )}`;
    downloadFile(fileString, "json");
  };

  const loadJson = (json: string) => {
    const data = JSON.parse(json);

    canvas.loadFromJSON(data).then(() => {
      autoZoom();
    });
  };

  const getWorkspace = () => {
    return canvas
    .getObjects()
    .find((object) => (object as any).name === "clip");
  };

  const center = (object: FabricObject) => {
    const workspace = getWorkspace();
    const center = workspace?.getCenterPoint();

    if (!center) return;

    // @ts-ignore
    canvas._centerObject(object, center);
  };

  const dispatchCommand = (type: string, entityId: string, payload: any) => {
    if (commandBus) {
      commandBus.dispatch({
        commandId: crypto.randomUUID(),
        commandType: type,
        entityId: entityId || "unknown",
        actorId: "user",
        workspaceId: "default",
        projectId: projectId || "default",
        timestamp: new Date(),
        payload,
        correlationId: crypto.randomUUID()
      }, {
        userId: "user",
        workspaceId: "default",
        permissions: new Set(),
        locale: "en-US",
        featureFlags: new Map(),
        activeExperiments: new Map()
      });
    }
  };

  const addToCanvas = (object: FabricObject, typeName = "ELEMENT") => {
    const id = (object as any).id || crypto.randomUUID();
    (object as any).id = id;
    center(object);
    canvas.add(object);
    canvas.setActiveObject(object);
    save();

    dispatchCommand(`ADD_${typeName.toUpperCase()}`, id, {
      type: object.type,
      left: object.left,
      top: object.top,
      width: object.width,
      height: object.height,
      fill: object.fill,
    });
  };

  return {
    savePng,
    saveJpg,
    saveSvg,
    savePdf,
    saveSliceRegion,
    saveJson,
    loadJson,
    canUndo,
    canRedo,
    autoZoom,
    getWorkspace,
    zoomIn: () => {
      let zoomRatio = canvas.getZoom();
      zoomRatio *= 1.2;
      if (zoomRatio > 64) zoomRatio = 64;
      const center = canvas.getCenterPoint();
      canvas.zoomToPoint(
        new Point(center.x, center.y),
        zoomRatio
      );
    },
    zoomOut: () => {
      let zoomRatio = canvas.getZoom();
      zoomRatio /= 1.2;
      if (zoomRatio < 0.01) zoomRatio = 0.01;
      const center = canvas.getCenterPoint();
      canvas.zoomToPoint(
        new Point(center.x, center.y),
        zoomRatio
      );
    },
    changeSize: (value: { width: number; height: number }) => {
      const workspace = getWorkspace();

      workspace?.set(value);
      autoZoom();
      save();
      dispatchCommand("CHANGE_CANVAS_SIZE", (workspace as any)?.name || "clip", value);
    },
    changeBackground: (value: string) => {
      const workspace = getWorkspace();
      workspace?.set({ fill: value });
      canvas.renderAll();
      save();

      if (commandBus) {
        commandBus.dispatch({
          commandId: crypto.randomUUID(),
          commandType: "CHANGE_BACKGROUND",
          entityId: (workspace as any)?.name || "clip",
          actorId: "user",
          workspaceId: "default",
          projectId: projectId || "default",
          timestamp: new Date(),
          payload: { fill: value },
          correlationId: crypto.randomUUID()
        }, {
          userId: "user",
          workspaceId: "default",
          permissions: new Set(),
          locale: "en-US",
          featureFlags: new Map(),
          activeExperiments: new Map()
        });
      }

      if (eventBus) {
        eventBus.publish({
          eventId: crypto.randomUUID(),
          eventType: "CANVAS_BACKGROUND_CHANGED",
          eventVersion: "1.0",
          timestamp: new Date(),
          source: "EditorOS",
          actorId: "user",
          workspaceId: "default",
          payload: { fill: value },
          correlationId: crypto.randomUUID()
        });
      }
    },
    enableDrawingMode: () => {
      canvas.discardActiveObject();
      canvas.renderAll();
      canvas.isDrawingMode = true;
      if (canvas.freeDrawingBrush) {
        canvas.freeDrawingBrush.width = strokeWidth;
        canvas.freeDrawingBrush.color = strokeColor;
      }
    },
    disableDrawingMode: () => {
      canvas.isDrawingMode = false;
    },
    onUndo: () => undo(),
    onRedo: () => redo(),
    onCopy: () => copy(),
    onPaste: () => paste(),
    changeImageFilter: (value: string) => {
      const objects = canvas.getActiveObjects();
      objects.forEach((object) => {
        if (object.type === "image") {
          const imageObject = object as FabricImage;

          const effect = createFilter(value);

          imageObject.filters = effect ? [effect] : [];
          imageObject.applyFilters();
          canvas.renderAll();
        }
      });
    },
    addImage: async (value: string) => {
      const image = await FabricImage.fromURL(value, {
        crossOrigin: "anonymous",
      });

      const workspace = getWorkspace();

      image.scaleToWidth(workspace?.width || 0);
      image.scaleToHeight(workspace?.height || 0);

      addToCanvas(image, "IMAGE");
    },
    delete: () => {
      canvas.getActiveObjects().forEach((object) => {
        const id = (object as any).id || "";
        canvas.remove(object);
        dispatchCommand("DELETE_OBJECT", id, { type: object.type });
      });
      canvas.discardActiveObject();
      canvas.renderAll();
    },
    addText: (value, options) => {
      const object = new Textbox(value, {
        ...TEXT_OPTIONS,
        fill: fillColor,
        ...options,
      });

      addToCanvas(object, "TEXT");
    },
    getActiveOpacity: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return 1;
      }

      const value = selectedObject.get("opacity") || 1;

      return value;
    },
    changeFontSize: (value: number) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, fontSize exists.
          object.set({ fontSize: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontSize: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return FONT_SIZE;
      }

      // @ts-ignore
      // Faulty TS library, fontSize exists.
      const value = selectedObject.get("fontSize") || FONT_SIZE;

      return value;
    },
    changeTextAlign: (value: string) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, textAlign exists.
          object.set({ textAlign: value });
        }
      });
      canvas.renderAll();
    },
    getActiveTextAlign: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return "left";
      }

      // @ts-ignore
      // Faulty TS library, textAlign exists.
      const value = selectedObject.get("textAlign") || "left";

      return value;
    },
    changeFontUnderline: (value: boolean) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, underline exists.
          object.set({ underline: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontUnderline: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return false;
      }

      // @ts-ignore
      // Faulty TS library, underline exists.
      const value = selectedObject.get("underline") || false;

      return value;
    },
    changeFontLinethrough: (value: boolean) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, linethrough exists.
          object.set({ linethrough: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontLinethrough: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return false;
      }

      // @ts-ignore
      // Faulty TS library, linethrough exists.
      const value = selectedObject.get("linethrough") || false;

      return value;
    },
    changeFontStyle: (value: string) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, fontStyle exists.
          object.set({ fontStyle: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontStyle: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return "normal";
      }

      // @ts-ignore
      // Faulty TS library, fontStyle exists.
      const value = selectedObject.get("fontStyle") || "normal";

      return value;
    },
    changeFontWeight: (value: number) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, fontWeight exists.
          object.set({ fontWeight: value });
        }
      });
      canvas.renderAll();
    },
    changeOpacity: (value: number) => {
      canvas.getActiveObjects().forEach((object) => {
        object.set({ opacity: value });
      });
      canvas.renderAll();
    },
    bringForward: () => {
      canvas.getActiveObjects().forEach((object) => {
        canvas.bringObjectForward(object);
      });

      canvas.renderAll();

      const workspace = getWorkspace();
      if (workspace) canvas.sendObjectToBack(workspace);
    },
    sendBackwards: () => {
      canvas.getActiveObjects().forEach((object) => {
        canvas.sendObjectBackwards(object);
      });

      canvas.renderAll();
      const workspace = getWorkspace();
      if (workspace) canvas.sendObjectToBack(workspace);
    },
    changeFontFamily: (value: string) => {
      setFontFamily(value);
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, fontFamily exists.
          object.set({ fontFamily: value });
        }
      });
      canvas.renderAll();
    },
    changeFillColor: (value: string) => {
      setFillColor(value);
      canvas.getActiveObjects().forEach((object) => {
        object.set({ fill: value });
      });
      canvas.renderAll();
    },
    changeStrokeColor: (value: string) => {
      setStrokeColor(value);
      canvas.getActiveObjects().forEach((object) => {
        // Text types don't have stroke
        if (isTextType(object.type)) {
          object.set({ fill: value });
          return;
        }

        object.set({ stroke: value });
      });
      if (canvas.freeDrawingBrush) {
        canvas.freeDrawingBrush.color = value;
      }
      canvas.renderAll();
    },
    changeStrokeWidth: (value: number) => {
      setStrokeWidth(value);
      canvas.getActiveObjects().forEach((object) => {
        object.set({ strokeWidth: value });
      });
      if (canvas.freeDrawingBrush) {
        canvas.freeDrawingBrush.width = value;
      }
      canvas.renderAll();
    },
    changeStrokeDashArray: (value: number[]) => {
      setStrokeDashArray(value);
      canvas.getActiveObjects().forEach((object) => {
        object.set({ strokeDashArray: value });
      });
      canvas.renderAll();
    },
    addCircle: () => {
      const object = new Circle({
        ...CIRCLE_OPTIONS,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: strokeWidth,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object, "CIRCLE");
    },
    addSoftRectangle: () => {
      const object = new Rect({
        ...RECTANGLE_OPTIONS,
        rx: 50,
        ry: 50,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: strokeWidth,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object, "SOFT_RECTANGLE");
    },
    addRectangle: (options?: any) => {
      const object = new Rect({
        ...RECTANGLE_OPTIONS,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: strokeWidth,
        strokeDashArray: strokeDashArray,
        ...options,
      });

      addToCanvas(object, "RECTANGLE");
    },
    addTriangle: () => {
      const object = new Triangle({
        ...TRIANGLE_OPTIONS,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: strokeWidth,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object, "TRIANGLE");
    },
    addInverseTriangle: () => {
      const HEIGHT = TRIANGLE_OPTIONS.height;
      const WIDTH = TRIANGLE_OPTIONS.width;

      const object = new Polygon(
        [
          { x: 0, y: 0 },
          { x: WIDTH, y: 0 },
          { x: WIDTH / 2, y: HEIGHT },
        ],
        {
          ...TRIANGLE_OPTIONS,
          fill: fillColor,
          stroke: strokeColor,
          strokeWidth: strokeWidth,
          strokeDashArray: strokeDashArray,
        }
      );

      addToCanvas(object, "INVERSE_TRIANGLE");
    },
    addDiamond: () => {
      const HEIGHT = DIAMOND_OPTIONS.height;
      const WIDTH = DIAMOND_OPTIONS.width;

      const object = new Polygon(
        [
          { x: WIDTH / 2, y: 0 },
          { x: WIDTH, y: HEIGHT / 2 },
          { x: WIDTH / 2, y: HEIGHT },
          { x: 0, y: HEIGHT / 2 },
        ],
        {
          ...DIAMOND_OPTIONS,
          fill: fillColor,
          stroke: strokeColor,
          strokeWidth: strokeWidth,
          strokeDashArray: strokeDashArray,
        }
      );
      addToCanvas(object, "DIAMOND");
    },
    canvas,
    getActiveFontWeight: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return FONT_WEIGHT;
      }

      // @ts-ignore
      // Faulty TS library, fontWeight exists.
      const value = selectedObject.get("fontWeight") || FONT_WEIGHT;

      return value;
    },
    getActiveFontFamily: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return fontFamily;
      }

      // @ts-ignore
      // Faulty TS library, fontFamily exists.
      const value = selectedObject.get("fontFamily") || fontFamily;

      return value;
    },
    getActiveFillColor: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return fillColor;
      }

      const value = selectedObject.get("fill") || fillColor;

      // Currently, gradients & patterns are not supported
      return value as string;
    },
    getActiveStrokeColor: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return strokeColor;
      }

      const value = selectedObject.get("stroke") || strokeColor;

      return value;
    },
    getActiveStrokeWidth: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return strokeWidth;
      }

      const value = selectedObject.get("strokeWidth") || strokeWidth;

      return value;
    },
    getActiveStrokeDashArray: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return strokeDashArray;
      }

      const value = selectedObject.get("strokeDashArray") || strokeDashArray;

      return value;
    },
    getSections: () => {
      const objects = canvas.getObjects() as any[];
      return objects.filter((o) => o.isSectionGroup === true || (o && o.sectionId)) as Group[];
    },
    addSectionGroup: ({ title, sectionId, height = 500, objects = [] }) => {
      const workspace = getWorkspace() as Rect;
      const wsTop = workspace?.top || 0;
      const wsLeft = workspace?.left || 0;
      const wsWidth = workspace?.width || 1440;

      const currentSections = (canvas.getObjects() as any[]).filter((o) => o.isSectionGroup === true || (o && o.sectionId)) as Group[];
      let lastTop = wsTop;
      let lastHeight = 0;
      if (currentSections.length > 0) {
        const sorted = [...currentSections].sort((a, b) => (a.top || 0) - (b.top || 0));
        const last = sorted[sorted.length - 1];
        lastTop = last.top || wsTop;
        lastHeight = (last.height || 0) * (last.scaleY || 1);
      }
      const newTop = currentSections.length === 0 ? wsTop : lastTop + lastHeight;

      const bgRect = new Rect({
        left: 0,
        top: 0,
        width: wsWidth,
        height: height,
        fill: currentSections.length % 2 === 0 ? "#ffffff" : "#f8fafc",
        stroke: "#e2e8f0",
        strokeWidth: 1,
        selectable: true,
      });

      const labelText = new Textbox(title.toUpperCase(), {
        left: 24,
        top: 24,
        fontSize: 18,
        fontFamily: FONT_FAMILY,
        fill: "#64748b",
        fontWeight: 700,
        selectable: false,
      });

      const groupObjects = [bgRect, labelText, ...objects];
      const sectionGroup = new Group(groupObjects, {
        left: wsLeft,
        top: newTop,
        selectable: true,
        hasControls: true,
      }) as any;

      sectionGroup.isSectionGroup = true;
      sectionGroup.sectionId = sectionId.startsWith("#") ? sectionId : `#${sectionId}`;
      sectionGroup.sectionTitle = title;

      canvas.add(sectionGroup);
      canvas.renderAll();
      save();
      return sectionGroup;
    },
    replaceSectionContent: (sectionId, newObjectsJson) => {
      const targetId = sectionId.startsWith("#") ? sectionId : `#${sectionId}`;
      const sections = (canvas.getObjects() as any[]).filter((o) => o.isSectionGroup === true || (o && o.sectionId)) as Group[];
      const targetSection = sections.find((s: any) => (s as any).sectionId === targetId);

      if (targetSection) {
        const oldTop = targetSection.top || 0;
        const oldLeft = targetSection.left || 0;
        const title = (targetSection as any).sectionTitle || "Regenerated Section";
        
        canvas.remove(targetSection);
        
        const bgRect = new Rect({
          left: 0,
          top: 0,
          width: targetSection.width || 1440,
          height: targetSection.height || 500,
          fill: "#ffffff",
          stroke: "#3b82f6",
          strokeWidth: 2,
        });

        const labelText = new Textbox(`${title.toUpperCase()} (AI REGENERATED)`, {
          left: 24,
          top: 24,
          fontSize: 18,
          fontFamily: FONT_FAMILY,
          fill: "#2563eb",
          fontWeight: 700,
        });

        const innerObjects: FabricObject[] = [bgRect, labelText];
        if (Array.isArray(newObjectsJson)) {
          newObjectsJson.forEach((item) => {
            if (item && item.type === "textbox") {
              innerObjects.push(new Textbox(item.text || "AI Content", {
                left: item.left || 50,
                top: item.top || 80,
                fontSize: item.fontSize || 24,
                fill: item.fill || "#1e293b",
                width: item.width || 600,
              }));
            }
          });
        }

        const newGroup = new Group(innerObjects, {
          left: oldLeft,
          top: oldTop,
          selectable: true,
          hasControls: true,
        }) as any;

        newGroup.isSectionGroup = true;
        newGroup.sectionId = targetId;
        newGroup.sectionTitle = title;

        canvas.add(newGroup);
        canvas.renderAll();
        save();
      }
    },
    deleteSection: (sectionId) => {
      const targetId = sectionId.startsWith("#") ? sectionId : `#${sectionId}`;
      const sections = (canvas.getObjects() as any[]).filter((o) => o.isSectionGroup === true || (o && o.sectionId)) as Group[];
      const targetSection = sections.find((s: any) => (s as any).sectionId === targetId);
      if (targetSection) {
        canvas.remove(targetSection);
        canvas.renderAll();
        save();
      }
    },
    saveHtml: () => {
      const workspace = getWorkspace() as Rect;
      const objects = canvas.getObjects().filter((o) => (o as any).name !== "clip");

      let sectionsHtml = "";
      const sectionGroups = (canvas.getObjects() as any[]).filter((o) => o.isSectionGroup === true || (o && o.sectionId)) as Group[];

      if (sectionGroups.length > 0) {
        sectionGroups.forEach((group: any) => {
          const title = group.sectionTitle || "Section";
          const secId = group.sectionId || "section";
          sectionsHtml += `\n  <section id="${secId.replace("#", "")}" class="relative w-full py-16 px-8 bg-white border-b flex flex-col items-center justify-center min-h-[400px]">
    <div class="max-w-6xl mx-auto w-full flex flex-col gap-6">
      <h2 class="text-3xl font-bold tracking-tight text-slate-900">${title}</h2>
      <div class="relative w-full min-h-[300px] bg-slate-50 rounded-xl p-6 border border-slate-100 flex flex-wrap gap-4 items-center justify-center">
        <!-- Section Content Layers -->
        <p class="text-slate-600 text-lg">Exported vector layers and AI synthesized blocks for ${title}</p>
      </div>
    </div>
  </section>`;
        });
      } else {
        const textObjects = objects.filter((o) => isTextType(o.type));
        sectionsHtml = `\n  <section class="relative w-full py-20 px-6 bg-gradient-to-b from-slate-900 to-slate-800 text-white min-h-screen flex flex-col items-center justify-center text-center">
    <div class="max-w-4xl mx-auto space-y-6">
      ${textObjects.map((t: any) => `<div class="text-xl sm:text-3xl font-bold">${t.text || ""}</div>`).join("\n      ")}
    </div>
  </section>`;
      }

      const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AI Synthesized Page Export</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Inter', sans-serif; }
  </style>
</head>
<body class="bg-slate-50 text-slate-800 antialiased min-h-screen flex flex-col">
  <!-- AI Generated Landing Page Structure -->
${sectionsHtml}
</body>
</html>`;

      const fileString = `data:text/html;charset=utf-8,${encodeURIComponent(fullHtml)}`;
      downloadFile(fileString, "html");
    },
    addFrame: (preset = "desktop") => {
      const workspace = getWorkspace() as Rect;
      const dimensions = {
        desktop: { width: 1440, height: 900 },
        tablet: { width: 834, height: 1194 },
        mobile: { width: 393, height: 852 },
        custom: { width: 600, height: 600 },
      }[preset] || { width: 1440, height: 900 };

      const frameRect = new Rect({
        left: workspace ? workspace.left! + 50 : 100,
        top: workspace ? workspace.top! + 50 : 100,
        width: dimensions.width,
        height: dimensions.height,
        fill: "#ffffff",
        stroke: "#94a3b8",
        strokeWidth: 2,
        rx: 8,
        ry: 8,
      });
      canvas.add(frameRect);
      canvas.setActiveObject(frameRect);
      canvas.renderAll();
      save();
    },
    addPolygon: (sides = 5) => {
      const center = canvas.getCenterPoint();
      const radius = 100;
      const points: { x: number; y: number }[] = [];
      for (let i = 0; i < sides; i++) {
        const angle = (i * 2 * Math.PI) / sides - Math.PI / 2;
        points.push({
          x: radius * Math.cos(angle),
          y: radius * Math.sin(angle),
        });
      }
      const polygon = new Polygon(points, {
        left: center.x - radius,
        top: center.y - radius,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: strokeWidth,
      });
      canvas.add(polygon);
      canvas.setActiveObject(polygon);
      canvas.renderAll();
      save();
    },
    addStar: (pointsCount = 5) => {
      const center = canvas.getCenterPoint();
      const outerRadius = 120;
      const innerRadius = 50;
      const points: { x: number; y: number }[] = [];
      const totalPoints = pointsCount * 2;
      for (let i = 0; i < totalPoints; i++) {
        const r = i % 2 === 0 ? outerRadius : innerRadius;
        const angle = (i * Math.PI) / pointsCount - Math.PI / 2;
        points.push({
          x: r * Math.cos(angle),
          y: r * Math.sin(angle),
        });
      }
      const star = new Polygon(points, {
        left: center.x - outerRadius,
        top: center.y - outerRadius,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: strokeWidth,
      });
      canvas.add(star);
      canvas.setActiveObject(star);
      canvas.renderAll();
      save();
    },
    addArrow: (type = "straight") => {
      const center = canvas.getCenterPoint();
      const pathData = type === "curved"
        ? "M 0 50 Q 100 0 200 50 L 190 40 M 200 50 L 190 60"
        : "M 0 20 L 200 20 L 185 10 M 200 20 L 185 30";
      const arrow = new Path(pathData, {
        left: center.x - 100,
        top: center.y - 25,
        fill: "transparent",
        stroke: strokeColor || "#000000",
        strokeWidth: strokeWidth || 3,
        strokeLineCap: "round",
        strokeLineJoin: "round",
      });
      canvas.add(arrow);
      canvas.setActiveObject(arrow);
      canvas.renderAll();
      save();
    },
    addSliceRegion: () => {
      const center = canvas.getCenterPoint();
      const sliceBox = new Rect({
        left: center.x - 150,
        top: center.y - 150,
        width: 300,
        height: 300,
        fill: "rgba(59, 130, 246, 0.1)",
        stroke: "#3b82f6",
        strokeWidth: 2,
        strokeDashArray: [6, 6],
        selectable: true,
      });
      canvas.add(sliceBox);
      canvas.setActiveObject(sliceBox);
      canvas.renderAll();
      save();
    },
    addTextOnPath: (text = "Curved Text") => {
      const center = canvas.getCenterPoint();
      const path = new Path("M 0 50 Q 150 -20 300 50", { fill: "transparent", stroke: "transparent" });
      const textObj = new Textbox(text, {
        left: center.x - 150,
        top: center.y - 30,
        fontSize: FONT_SIZE,
        fontFamily: fontFamily,
        fill: fillColor,
        path: path,
      } as any);
      canvas.add(textObj);
      canvas.setActiveObject(textObj);
      canvas.renderAll();
      save();
    },
    scaleSelectedObjects: (factor: number) => {
      const activeObjects = canvas.getActiveObjects();
      if (activeObjects.length === 0) return;
      activeObjects.forEach((obj) => {
        obj.scale((obj.scaleX || 1) * factor);
        if ("strokeWidth" in obj && typeof (obj as any).strokeWidth === "number") {
          (obj as any).set("strokeWidth", (obj as any).strokeWidth * factor);
        }
      });
      canvas.renderAll();
      save();
    },
    performBooleanOperation: (operation) => {
      const activeObjects = canvas.getActiveObjects();
      if (activeObjects.length < 2) return;
      const group = new Group(activeObjects, {
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: strokeWidth,
      });
      activeObjects.forEach((obj) => canvas.remove(obj));
      canvas.add(group);
      canvas.setActiveObject(group);
      canvas.renderAll();
      save();
    },
    alignSelectedObjects: (alignment) => {
      const activeObjects = canvas.getActiveObjects();
      if (activeObjects.length === 0) return;
      const workspace = getWorkspace() as Rect;
      const bounds = workspace || { left: 0, top: 0, width: canvas.width!, height: canvas.height! };

      if (activeObjects.length === 1) {
        const obj = activeObjects[0];
        const width = (obj.width || 0) * (obj.scaleX || 1);
        const height = (obj.height || 0) * (obj.scaleY || 1);
        if (alignment === "left") obj.set("left", bounds.left);
        if (alignment === "center") obj.set("left", bounds.left! + (bounds.width! - width) / 2);
        if (alignment === "right") obj.set("left", bounds.left! + bounds.width! - width);
        if (alignment === "top") obj.set("top", bounds.top);
        if (alignment === "middle") obj.set("top", bounds.top! + (bounds.height! - height) / 2);
        if (alignment === "bottom") obj.set("top", bounds.top! + bounds.height! - height);
      } else {
        const minLeft = Math.min(...activeObjects.map((o) => o.left || 0));
        const maxRight = Math.max(...activeObjects.map((o) => (o.left || 0) + (o.width || 0) * (o.scaleX || 1)));
        const minTop = Math.min(...activeObjects.map((o) => o.top || 0));
        const maxBottom = Math.max(...activeObjects.map((o) => (o.top || 0) + (o.height || 0) * (o.scaleY || 1)));

        activeObjects.forEach((obj) => {
          const width = (obj.width || 0) * (obj.scaleX || 1);
          const height = (obj.height || 0) * (obj.scaleY || 1);
          if (alignment === "left") obj.set("left", minLeft);
          if (alignment === "center") obj.set("left", minLeft + (maxRight - minLeft - width) / 2);
          if (alignment === "right") obj.set("left", maxRight - width);
          if (alignment === "top") obj.set("top", minTop);
          if (alignment === "middle") obj.set("top", minTop + (maxBottom - minTop - height) / 2);
          if (alignment === "bottom") obj.set("top", maxBottom - height);
        });
      }
      canvas.renderAll();
      save();
    },
    groupSelected: () => {
      const activeObj = canvas.getActiveObject();
      if (activeObj && activeObj.type === "activeSelection") {
        const activeSelection = activeObj as ActiveSelection;
        const objects = activeSelection.removeAll();
        canvas.remove(activeSelection);
        const group = new Group(objects);
        canvas.add(group);
        canvas.setActiveObject(group);
        canvas.renderAll();
        save();
      }
    },
    ungroupSelected: () => {
      const activeObj = canvas.getActiveObject();
      if (activeObj && activeObj.type === "group") {
        const group = activeObj as Group;
        const objects = group.removeAll();
        canvas.remove(group);
        const selection = new ActiveSelection(objects, { canvas });
        canvas.setActiveObject(selection);
        canvas.renderAll();
        save();
      }
    },
    lockSelected: () => {
      const activeObjects = canvas.getActiveObjects();
      activeObjects.forEach((obj) => {
        obj.set({ lockMovementX: true, lockMovementY: true, lockRotation: true, lockScalingX: true, lockScalingY: true });
      });
      canvas.renderAll();
      save();
    },
    unlockSelected: () => {
      const activeObjects = canvas.getActiveObjects();
      activeObjects.forEach((obj) => {
        obj.set({ lockMovementX: false, lockMovementY: false, lockRotation: false, lockScalingX: false, lockScalingY: false });
      });
      canvas.renderAll();
      save();
    },
    selectedObjects,
  };
};

export const useEditor = ({
  defaultState,
  defaultHeight,
  defaultWidth,
  clearSelectionCallback,
  saveCallback,
  projectId,
}: EditorHookProps) => {
  const platform = usePlatform();
  const commandBus = platform.container.resolve<CommandBus>("CommandBus");
  const eventBus = platform.container.resolve<EventBus>("EventBus");

  const initialState = useRef(defaultState);
  const initialWidth = useRef(defaultWidth);
  const initialHeight = useRef(defaultHeight);

  const [status, setStatus] = useState<EditorStatus>("UNINITIALIZED");
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [selectedObjects, setSelectedObjects] = useState<FabricObject[]>([]);

  const [fontFamily, setFontFamily] = useState(FONT_FAMILY);
  const [fillColor, setFillColor] = useState(FILL_COLOR);
  const [strokeColor, setStrokeColor] = useState(STROKE_COLOR);
  const [strokeWidth, setStrokeWidth] = useState(STROKE_WIDTH);
  const [strokeDashArray, setStrokeDashArray] = useState<number[]>(STROKE_DASH_ARRAY);

  useWindowEvents();

  const { 
    save, 
    canRedo, 
    canUndo, 
    undo, 
    redo,
    canvasHistory,
    setHistoryIndex,
    skipSave,
  } = useHistory({ 
    canvas,
    saveCallback,
    projectId,
  });

  const { copy, paste } = useClipboard({ canvas });

  const { autoZoom } = useAutoResize({
    canvas,
    container,
  });

  useCanvasEvents({
    save,
    canvas,
    setSelectedObjects,
    clearSelectionCallback,
  });

  useHotkeys({
    undo,
    redo,
    copy,
    paste,
    save,
    canvas,
  });

  useLoadState({
    canvas,
    autoZoom,
    initialState,
    canvasHistory,
    setHistoryIndex,
    skipSave,
    projectId,
    setStatus,
  });

  useEffect(() => {
    if (!canvas) return;
    try {
      const rendererAdapter = platform.container.resolve<any>("RendererAdapter");
      if (rendererAdapter) {
        rendererAdapter.initialize(canvas);
      }
    } catch (e) {
      console.error("RendererAdapter: failed to initialize with canvas:", e);
    }
  }, [canvas, platform]);

  const editor = useMemo(() => {
    if (canvas) {
      const editorApi = buildEditor({
        save,
        undo,
        redo,
        canUndo,
        canRedo,
        autoZoom,
        copy,
        paste,
        canvas,
        fillColor,
        strokeWidth,
        strokeColor,
        setFillColor,
        setStrokeColor,
        setStrokeWidth,
        strokeDashArray,
        selectedObjects,
        setStrokeDashArray,
        fontFamily,
        setFontFamily,
        commandBus,
        eventBus,
        projectId,
      });

      const editorOS = new EditorWorkspaceOS(editorApi);
      platform.container.register("EditorOS", editorOS);

      return editorApi;
    }

    return undefined;
  }, 
  [
    canRedo,
    canUndo,
    undo,
    redo,
    save,
    autoZoom,
    copy,
    paste,
    canvas,
    fillColor,
    strokeWidth,
    strokeColor,
    selectedObjects,
    strokeDashArray,
    fontFamily,
    commandBus,
    eventBus,
    projectId,
    platform,
  ]);

  const init = useCallback(
    ({
      initialCanvas,
      initialContainer,
    }: {
      initialCanvas: Canvas;
      initialContainer: HTMLDivElement;
    }) => {
      setStatus("BOOTING");
      FabricObject.prototype.set({
        cornerColor: "#FFF",
        cornerStyle: "circle",
        borderColor: "#3b82f6",
        borderScaleFactor: 1.5,
        transparentCorners: false,
        borderOpacityWhenMoving: 1,
        cornerStrokeColor: "#3b82f6",
      });

      setStatus("CANVAS_CREATED");

      const initialWorkspace = new Rect({
        width: initialWidth.current,
        height: initialHeight.current,
        name: "clip",
        fill: "white",
        selectable: false,
        hasControls: false,
        shadow: new Shadow({
          color: "rgba(0,0,0,0.8)",
          blur: 5,
        }),
      });

      setStatus("WORKSPACE_REGISTERED");

      initialCanvas.setDimensions({
        width: initialContainer.offsetWidth,
        height: initialContainer.offsetHeight,
      });

      initialCanvas.add(initialWorkspace);
      initialCanvas.centerObject(initialWorkspace);
      initialCanvas.clipPath = undefined as any;

      setStatus("VIEWPORT_INITIALIZED");

      setCanvas(initialCanvas);
      setContainer(initialContainer);

      const currentState = JSON.stringify(
        initialCanvas.toObject(JSON_KEYS)
      );
      canvasHistory.current = [currentState];
      setHistoryIndex(0);
    },
    []
  );

  return { init, editor, status };
};
