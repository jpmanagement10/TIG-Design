import { DependencyContainer } from "./dependency-container";
import { IModule } from "./module";
import { ILifecycle, PlatformLifecycleState } from "./lifecycle";

/**
 * The core orchestration kernel of the Creative Operating System.
 * Coordinates module registration, startup, shutdown, and capability mappings.
 */
export class PlatformKernel implements ILifecycle {
  private modules = new Map<string, IModule>();
  private state = PlatformLifecycleState.UNINITIALIZED;
  public readonly container = new DependencyContainer();

  /**
   * Register a module with the kernel.
   * Modules must be registered before platform startup.
   */
  public registerModule(platformModule: IModule): void {
    if (this.state !== PlatformLifecycleState.UNINITIALIZED) {
      throw new Error("Cannot register modules after the platform kernel has started initializing.");
    }
    if (this.modules.has(platformModule.name)) {
      throw new Error(`Module '${platformModule.name}' is already registered with the kernel.`);
    }
    this.modules.set(platformModule.name, platformModule);
  }

  /**
   * Retrieves a registered module instance by name.
   */
  public getModule<T extends IModule>(name: string): T {
    const platformModule = this.modules.get(name);
    if (!platformModule) {
      throw new Error(`Module '${name}' is not registered with the kernel.`);
    }
    return platformModule as T;
  }

  /**
   * Bootstraps the platform kernel, calling initialize and startup hooks on all modules.
   */
  public async startup(): Promise<void> {
    if (this.state !== PlatformLifecycleState.UNINITIALIZED && this.state !== PlatformLifecycleState.STOPPED) {
      return;
    }

    this.state = PlatformLifecycleState.INITIALIZING;

    // 1. Initialize all modules in registration order
    const moduleList = Array.from(this.modules.values());
    for (const platformModule of moduleList) {
      await platformModule.initialize(this);
    }

    // 2. Call startup hooks
    for (const platformModule of moduleList) {
      if (platformModule.onStartup) {
        await platformModule.onStartup();
      }
    }

    this.state = PlatformLifecycleState.RUNNING;
  }

  /**
   * Shuts down all platform modules in reverse registration order.
   */
  public async shutdown(): Promise<void> {
    if (this.state !== PlatformLifecycleState.RUNNING) {
      return;
    }

    this.state = PlatformLifecycleState.SHUTTING_DOWN;

    const reverseModules = Array.from(this.modules.values()).reverse();
    for (const platformModule of reverseModules) {
      if (platformModule.onShutdown) {
        await platformModule.onShutdown();
      }
    }

    this.state = PlatformLifecycleState.STOPPED;
  }

  /**
   * Returns the current lifecycle state of the kernel.
   */
  public getState(): PlatformLifecycleState {
    return this.state;
  }
}
