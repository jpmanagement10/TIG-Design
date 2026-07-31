/**
 * Defines platform lifecycle states.
 */
export enum PlatformLifecycleState {
  UNINITIALIZED = "UNINITIALIZED",
  INITIALIZING = "INITIALIZING",
  RUNNING = "RUNNING",
  SHUTTING_DOWN = "SHUTTING_DOWN",
  STOPPED = "STOPPED",
}

/**
 * Standard contract for objects that manage platform lifecycle operations.
 */
export interface ILifecycle {
  startup(): Promise<void>;
  shutdown(): Promise<void>;
  getState(): PlatformLifecycleState;
}
