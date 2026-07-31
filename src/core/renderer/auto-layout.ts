import { fabric } from "fabric";
import { THEME_PALETTES, TYPOGRAPHY_TOKENS, RADIUS_TOKENS, SPACING_TOKENS, ColorPalette } from "../design-system/tokens";

export interface LayoutBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface FlexLayoutOptions {
  direction?: "vertical" | "horizontal";
  padding?: number | { top?: number; bottom?: number; left?: number; right?: number };
  gap?: number;
  alignItems?: "start" | "center" | "stretch";
  justifyContent?: "start" | "center" | "space-between";
  columns?: number;
}

export class DeterministicAutoLayoutEngine {
  /**
   * Calculates deterministic coordinates for a flex container and its child elements.
   * Eliminates LLM coordinate guessing by computing exact layout bounds mathematically.
   */
  public static layoutFlexContainer(
    startX: number,
    startY: number,
    containerWidth: number,
    childrenHeights: number[],
    options: FlexLayoutOptions = {}
  ): { containerBox: LayoutBox; childBoxes: LayoutBox[] } {
    const direction = options.direction || "vertical";
    const gap = options.gap ?? SPACING_TOKENS.sp16;
    
    let padTop = SPACING_TOKENS.sp24;
    let padBottom = SPACING_TOKENS.sp24;
    let padLeft = SPACING_TOKENS.sp24;
    let padRight = SPACING_TOKENS.sp24;

    if (typeof options.padding === "number") {
      padTop = padBottom = padLeft = padRight = options.padding;
    } else if (options.padding) {
      padTop = options.padding.top ?? padTop;
      padBottom = options.padding.bottom ?? padBottom;
      padLeft = options.padding.left ?? padLeft;
      padRight = options.padding.right ?? padRight;
    }

    const contentWidth = containerWidth - (padLeft + padRight);
    const childBoxes: LayoutBox[] = [];

    if (direction === "vertical") {
      let currentY = startY + padTop;

      for (const h of childrenHeights) {
        childBoxes.push({
          left: startX + padLeft,
          top: currentY,
          width: contentWidth,
          height: h,
        });
        currentY += h + gap;
      }

      const totalHeight = (currentY - gap) + padBottom - startY;

      return {
        containerBox: {
          left: startX,
          top: startY,
          width: containerWidth,
          height: totalHeight,
        },
        childBoxes,
      };
    } else {
      // Horizontal Flex Row or Grid
      const cols = options.columns || childrenHeights.length || 1;
      const colWidth = (contentWidth - (cols - 1) * gap) / cols;
      let maxH = 0;
      let currentX = startX + padLeft;

      for (let i = 0; i < childrenHeights.length; i++) {
        const h = childrenHeights[i];
        childBoxes.push({
          left: currentX,
          top: startY + padTop,
          width: colWidth,
          height: h,
        });
        if (h > maxH) maxH = h;
        currentX += colWidth + gap;
      }

      const totalHeight = padTop + maxH + padBottom;

      return {
        containerBox: {
          left: startX,
          top: startY,
          width: containerWidth,
          height: totalHeight,
        },
        childBoxes,
      };
    }
  }

  /**
   * Helper to estimate text height given font size, width constraint, and line length.
   */
  public static estimateTextHeight(text: string, fontSize: number, containerWidth: number): number {
    const charWidth = fontSize * 0.55;
    const charsPerLine = Math.max(10, Math.floor(containerWidth / charWidth));
    const lineCount = Math.ceil(text.length / charsPerLine) || 1;
    return Math.round(lineCount * fontSize * 1.35);
  }
}
