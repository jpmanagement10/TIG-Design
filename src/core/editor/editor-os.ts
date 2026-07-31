import { IRendererAdapter } from "../contracts";

/**
 * Interface contract for the Canvas control engine.
 */
export interface ICanvasEngine {
  readonly renderer: IRendererAdapter;
  zoomToFit(): void;
  panTo(x: number, y: number): void;
  setDimensions(width: number, height: number): void;
}

/**
 * Interface contract for EditorOS tool operations.
 */
export interface IToolSystem {
  readonly activeToolName: string;
  registerTool(name: string, tool: any): void;
  activateTool(name: string): void;
}

/**
 * Interface contract for tracking the current item selections in EditorOS.
 */
export interface ISelectionEngine {
  readonly selectedEntityIds: string[];
  select(entityId: string): void;
  selectMultiple(entityIds: string[]): void;
  clear(): void;
}

/**
 * Main coordinator wrapper managing subcomponents in the interactive workspace.
 * Subsystems communicate through unified events rather than direct structural bindings.
 */
export interface IEditorOSSubsystems {
  readonly canvas: ICanvasEngine;
  readonly tools: IToolSystem;
  readonly selection: ISelectionEngine;
  readonly layers: any;
  readonly clipboard: any;
  readonly keyboard: any;
}
