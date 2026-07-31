import { IEditorOS } from "@/core/contracts";

/**
 * Concrete implementation of IEditorOS.
 * Adapts canvas hooks API parameters to core service boundaries.
 */
export class EditorWorkspaceOS implements IEditorOS {
  public activeTool = "SELECT";
  private editorInstance: any;

  constructor(editorInstance: any) {
    this.editorInstance = editorInstance;
  }

  /**
   * Switches the active workspace editing tool (e.g. Select, Pencil drawing).
   */
  public switchTool(toolName: string): void {
    this.activeTool = toolName;
    if (toolName === "PENCIL") {
      this.editorInstance.enableDrawingMode();
    } else {
      this.editorInstance.disableDrawingMode();
    }
  }

  /**
   * Retrieves active items selection array.
   */
  public getSelection(): string[] {
    if (this.editorInstance && this.editorInstance.selectedObjects) {
      return this.editorInstance.selectedObjects.map((obj: any) => obj.id || obj.name || "");
    }
    return [];
  }

  /**
   * Rolls back last action.
   */
  public undo(): void {
    if (this.editorInstance && typeof this.editorInstance.onUndo === "function") {
      this.editorInstance.onUndo();
    }
  }

  /**
   * Replays next action.
   */
  public redo(): void {
    if (this.editorInstance && typeof this.editorInstance.onRedo === "function") {
      this.editorInstance.onRedo();
    }
  }
}
