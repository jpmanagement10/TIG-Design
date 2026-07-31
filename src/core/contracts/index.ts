import { ExecutionContext } from "../runtime/context";
import { Entity, DesignJSON } from "../domain/types";

/**
 * Interface for the Rendering Abstraction Layer (RAL).
 * Decouples the editor from canvas rendering engines (FabricJS, CanvasKit, WebGPU).
 */
export interface IRendererAdapter {
  readonly adapterName: string;
  initialize(canvasElement: HTMLCanvasElement | any): Promise<void>;
  destroy(): void;
  renderScene(design: DesignJSON): Promise<void>;
  updateObject(entity: Entity): void;
  deleteObject(entityId: string): void;
  setViewport(zoom: number, panX: number, panY: number): void;
  clearSelection(): void;
  getSelection(): string[];
}

/**
 * Interface for the AI Gateway layer.
 * Governs multi-provider intelligence calls and routing policies.
 */
export interface IAIGateway {
  executeTask<TReq, TRes>(
    taskCode: string,
    request: TReq,
    context: ExecutionContext
  ): Promise<TRes>;
}

/**
 * Interface for the Design DSL Compiler.
 * Translates abstract layout DSL declarations into validated DesignJSON.
 */
export interface ICompiler {
  compile(dslString: string, context: ExecutionContext): Promise<ICompilerResult>;
}

export interface ICompilerResult {
  readonly success: boolean;
  readonly outputJson?: DesignJSON;
  readonly diagnostics: ICompilerDiagnostic[];
}

export interface ICompilerDiagnostic {
  readonly severity: "ERROR" | "WARNING" | "INFO";
  readonly message: string;
  readonly line?: number;
  readonly componentId?: string;
}

/**
 * Interface for the EditorOS container.
 * Coordinates all editing panel interactions.
 */
export interface IEditorOS {
  activeTool: string;
  switchTool(toolName: string): void;
  getSelection(): string[];
  undo(): void;
  redo(): void;
}

/**
 * Interface for the Storage Provider.
 */
export interface IStorageProvider {
  uploadFile(path: string, buffer: Buffer, mimeType: string): Promise<string>;
  deleteFile(path: string): Promise<void>;
  getDownloadUrl(path: string): Promise<string>;
}

/**
 * Interface for the Publishing and Deployment Platform.
 */
export interface IPublisher {
  publishProject(projectId: string, target: string, context: ExecutionContext): Promise<IPublishResult>;
}

export interface IPublishResult {
  readonly url: string;
  readonly timestamp: Date;
  readonly version: string;
}

/**
 * Interface for Sandbox Plugins.
 */
export interface IPlugin {
  readonly manifest: {
    readonly id: string;
    readonly version: string;
    readonly permissions: string[];
  };
  onLoad(context: any): Promise<void>;
  onUnload(): Promise<void>;
}

/**
 * Interface for Observability and Telemetry logging.
 */
export interface ITelemetryLogger {
  logInfo(message: string, context?: Record<string, any>): void;
  logWarning(message: string, context?: Record<string, any>): void;
  logError(message: string, error?: Error, context?: Record<string, any>): void;
  recordMetric(name: string, value: number, tags?: Record<string, string>): void;
  startTrace(spanName: string): ITelemetrySpan;
}

export interface ITelemetrySpan {
  end(): void;
}

/**
 * Interface for contextual RAG memory and knowledge retrieval.
 */
export interface IKnowledgeProvider {
  retrieveContext(query: string, limit: number, context: ExecutionContext): Promise<IKnowledgeContext[]>;
}

export interface IKnowledgeContext {
  readonly content: string;
  readonly source: string;
  readonly score: number;
}
