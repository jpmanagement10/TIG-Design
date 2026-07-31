import { IPlugin } from "../contracts";

/**
 * Sandboxed execution environment boundaries context for custom extensions.
 */
export interface PluginExecutionContext {
  readonly platformVersion: string;
  readonly workspaceId: string;
  /**
   * Safe access API token containing only scope-allowed capabilities.
   */
  readonly restrictedApiToken: string;
}

/**
 * Metadata descriptor that all plugins must register.
 */
export interface PluginManifest {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly author: string;
  readonly permissions: string[]; // e.g. ['READ_CANVAS', 'WRITE_CANVAS', 'EXTERNAL_FETCH']
  readonly sandboxRequired: boolean;
}

/**
 * Lifecycle controller hosting safe execution wrapper boxes.
 */
export abstract class PluginHost implements IPlugin {
  public abstract readonly manifest: PluginManifest;

  public abstract onLoad(context: PluginExecutionContext): Promise<void>;
  public abstract onUnload(): Promise<void>;

  /**
   * Safe sandboxed wrapper to execute custom plugin functions.
   */
  protected async runSafely<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err: any) {
      console.error(`PluginHost [${this.manifest.id}]: Sandbox execution error:`, err);
      throw new Error(`PluginSandboxError [${this.manifest.id}]: ${err?.message || err}`);
    }
  }
}
