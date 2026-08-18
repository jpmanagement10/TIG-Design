import { Canvas, FabricImage, FabricObject, FabricText, Point, Rect, Textbox } from "fabric";

import { IRendererAdapter } from "@/core/contracts";
import { DesignJSON, Entity } from "@/core/domain/types";

if (FabricText && FabricText.prototype) {
  (FabricText.prototype as any)._setTextStyles = function (ctx: any, charStyle: any, forMeasuring: any) {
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

/**
 * Concrete implementation of the Rendering Abstraction Layer (RAL) Adapter using FabricJS.
 * Translates hierarchical DesignJSON entities to drawing shape objects on the editor canvas.
 */
export class FabricRendererAdapter implements IRendererAdapter {
  public readonly adapterName = "FabricJS Renderer Adapter";
  private canvasInstance: Canvas | null = null;

  /**
   * Initialize adapter with target HTML canvas element or pre-existing fabric Canvas instance.
   */
  public async initialize(canvasElement: HTMLCanvasElement | Canvas): Promise<void> {
    if (canvasElement instanceof Canvas) {
      this.canvasInstance = canvasElement;
    } else {
      this.canvasInstance = new Canvas(canvasElement);
    }
  }

  /**
   * Destroys active canvas instance and releases memory bounds.
   */
  public destroy(): void {
    if (this.canvasInstance) {
      this.canvasInstance.dispose();
      this.canvasInstance = null;
    }
  }

  /**
   * Renders the full DesignJSON scene tree structure.
   */
  public async renderScene(design: DesignJSON): Promise<void> {
    if (!this.canvasInstance) return;

    this.canvasInstance.clear();

    // Convert entities pool to active Fabric shapes
    for (const entity of Object.values(design.entities)) {
      let shape: FabricObject | null = null;

      if (entity.type === "TEXT") {
        const textContent = entity.components.content?.textContent || "";
        shape = new Textbox(textContent, {
          id: entity.id,
          fill: entity.components.style?.fillColorToken || "#000000",
          fontFamily: entity.components.style?.typographyToken || "Inter",
          width: parseInt(entity.components.layout?.sizingWidth || "200"),
        } as any);
      } else if (entity.type === "IMAGE") {
        const src = entity.components.content?.imageUrl;
        if (src) {
          const img = await FabricImage.fromURL(src, { crossOrigin: "anonymous" }, { id: entity.id } as any);
          this.canvasInstance?.add(img);
        }
      } else {
        // Fallback container or background wrapper (Rect)
        shape = new Rect({
          id: entity.id,
          width: parseInt(entity.components.layout?.sizingWidth || "100"),
          height: parseInt(entity.components.layout?.sizingHeight || "100"),
          fill: entity.components.style?.fillColorToken || "#CCCCCC",
        } as any);
      }

      if (shape) {
        this.canvasInstance.add(shape);
      }
    }

    this.canvasInstance.renderAll();
  }

  /**
   * Dynamically mutates style attributes of an active canvas object.
   */
  public updateObject(entity: Entity): void {
    if (!this.canvasInstance) return;

    const shape = this.canvasInstance.getObjects().find((o) => (o as any).id === entity.id);
    if (shape) {
      shape.set({
        fill: entity.components.style?.fillColorToken,
      });
      this.canvasInstance.renderAll();
    }
  }

  /**
   * Removes an entity object from canvas.
   */
  public deleteObject(entityId: string): void {
    if (!this.canvasInstance) return;

    const shape = this.canvasInstance.getObjects().find((o) => (o as any).id === entityId);
    if (shape) {
      this.canvasInstance.remove(shape);
      this.canvasInstance.renderAll();
    }
  }

  /**
   * Sets zoom and pan coordinates inside canvas viewport.
   */
  public setViewport(zoom: number, panX: number, panY: number): void {
    if (!this.canvasInstance) return;

    this.canvasInstance.setZoom(zoom);
    this.canvasInstance.absolutePan(new Point(panX, panY));
    this.canvasInstance.renderAll();
  }

  /**
   * Discards selection indicators.
   */
  public clearSelection(): void {
    if (this.canvasInstance) {
      this.canvasInstance.discardActiveObject();
      this.canvasInstance.renderAll();
    }
  }

  /**
   * Resolves list of selected object IDs.
   */
  public getSelection(): string[] {
    if (!this.canvasInstance) return [];
    return this.canvasInstance.getActiveObjects().map((o) => (o as any).id || "");
  }
}
