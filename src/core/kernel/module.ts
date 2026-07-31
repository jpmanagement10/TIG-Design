import { PlatformKernel } from "./platform-kernel";

/**
 * Standard interface that all creative platform modules must implement.
 * Modules plug directly into the PlatformKernel during startup.
 */
export interface IModule {
  /**
   * The unique name of the module.
   */
  readonly name: string;

  /**
   * Initial setup hook called in registration order.
   * This is where modules should register their capabilities and services.
   */
  initialize(kernel: PlatformKernel): Promise<void>;

  /**
   * Optional lifecycle hook called after all modules have completed initialize().
   */
  onStartup?(): Promise<void>;

  /**
   * Optional lifecycle hook called when the platform is shutting down.
   */
  onShutdown?(): Promise<void>;
}
