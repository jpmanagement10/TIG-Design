/**
 * Minimal type-safe Dependency Injection (DI) Container.
 * Responsible for service registration and resolution.
 */
export class DependencyContainer {
  private services = new Map<string, any>();
  private factories = new Map<string, (container: DependencyContainer) => any>();

  /**
   * Register a concrete service instance as a singleton.
   */
  public register<T>(name: string, instance: T): void {
    this.services.set(name, instance);
  }

  /**
   * Register a lazy factory function that instantiates the service when resolved.
   */
  public registerFactory<T>(name: string, factory: (container: DependencyContainer) => T): void {
    this.factories.set(name, factory);
  }

  /**
   * Resolves the requested service instance by name.
   */
  public resolve<T>(name: string): T {
    if (this.services.has(name)) {
      return this.services.get(name) as T;
    }

    const factory = this.factories.get(name);
    if (factory) {
      const instance = factory(this);
      this.services.set(name, instance); // Cache resolved singleton instance
      return instance as T;
    }

    throw new Error(`Service ${name} could not be resolved by the DependencyContainer.`);
  }

  /**
   * Check if a service or factory is registered for the given name.
   */
  public has(name: string): boolean {
    return this.services.has(name) || this.factories.has(name);
  }
}
