export interface Point2D {
  readonly x: number;
  readonly y: number;
}

/**
 * Coordinate space transformation helper mapping.
 * Translates coordinates between World space (logical Design JSON coordinates),
 * View space (viewport zoom + pan offset adjustments), and Screen space (physical device pixels).
 */
export class CoordinateConverter {
  /**
   * Transforms world logical design coordinates to screen pixel coordinates.
   */
  public static worldToScreen(
    worldPoint: Point2D,
    zoom: number,
    panX: number,
    panY: number
  ): Point2D {
    return {
      x: worldPoint.x * zoom + panX,
      y: worldPoint.y * zoom + panY,
    };
  }

  /**
   * Transforms screen pixel coordinates to world logical design coordinates.
   */
  public static screenToWorld(
    screenPoint: Point2D,
    zoom: number,
    panX: number,
    panY: number
  ): Point2D {
    return {
      x: (screenPoint.x - panX) / zoom,
      y: (screenPoint.y - panY) / zoom,
    };
  }
}

/**
 * Frame budget telemetry helper to track render times.
 */
export class RenderBudgetTracker {
  private startTime = 0;

  public startFrame(): void {
    this.startTime = performance.now();
  }

  public endFrame(onMetrics: (latencyMs: number) => void): void {
    const elapsed = performance.now() - this.startTime;
    onMetrics(elapsed);
  }
}
