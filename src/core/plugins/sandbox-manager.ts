import { PluginHost, PluginManifest, PluginExecutionContext } from "./plugin-sdk";

/**
 * Access Violation Error thrown when a plugin attempts an action without holding required permissions.
 */
export class PluginPermissionError extends Error {
  constructor(pluginId: string, permission: string) {
    super(`PluginPermissionError: Plugin '${pluginId}' lacks required permission '${permission}'.`);
    this.name = "PluginPermissionError";
  }
}

/**
 * Secure Sandbox Manager and runtime extension lifecycle host.
 * Manages plugin isolation boundaries, manifests registration, and permission checks.
 */
export class PluginSandboxManager {
  private activePlugins = new Map<string, PluginHost>();

  /**
   * Registers and initializes a plugin within the sandbox context.
   */
  public async loadPlugin(plugin: PluginHost, context: PluginExecutionContext): Promise<void> {
    const { id } = plugin.manifest;

    if (this.activePlugins.has(id)) {
      throw new Error(`PluginSandboxManager: Plugin '${id}' is already loaded.`);
    }

    // Initialize plugin inside sandbox lifecycle
    await plugin.onLoad(context);
    this.activePlugins.set(id, plugin);
  }

  /**
   * Unloads and destroys an active plugin instance.
   */
  public async unloadPlugin(pluginId: string): Promise<void> {
    const plugin = this.activePlugins.get(pluginId);
    if (!plugin) return;

    await plugin.onUnload();
    this.activePlugins.delete(pluginId);
  }

  /**
   * Retrieves active plugin instance by ID.
   */
  public getPlugin(pluginId: string): PluginHost | undefined {
    return this.activePlugins.get(pluginId);
  }

  /**
   * Lists all active plugin manifests.
   */
  public listActivePlugins(): PluginManifest[] {
    return Array.from(this.activePlugins.values()).map((p) => p.manifest);
  }

  /**
   * Verifies if a plugin holds a specific permission token.
   */
  public hasPermission(pluginId: string, permissionCode: string): boolean {
    const plugin = this.activePlugins.get(pluginId);
    if (!plugin) return false;
    return plugin.manifest.permissions.includes(permissionCode) || plugin.manifest.permissions.includes("*");
  }

  /**
   * Executes a plugin method securely, enforcing permission boundaries.
   */
  public async executeSafely<T>(
    pluginId: string,
    actionName: string,
    requiredPermission: string | null,
    fn: (plugin: PluginHost) => Promise<T>
  ): Promise<T> {
    const plugin = this.activePlugins.get(pluginId);

    if (!plugin) {
      throw new Error(`PluginSandboxManager: Plugin '${pluginId}' not found.`);
    }

    if (requiredPermission && !this.hasPermission(pluginId, requiredPermission)) {
      throw new PluginPermissionError(pluginId, requiredPermission);
    }

    try {
      return await fn(plugin);
    } catch (err: any) {
      console.error(`PluginSandboxManager [${pluginId}]: Error executing action '${actionName}':`, err);
      throw new Error(`PluginExecutionError [${pluginId}:${actionName}]: ${err?.message || err}`);
    }
  }
}
