/**
 * Represents the execution state of the current user session or background worker task.
 * Passed through subsystem layers to enforce security, localization, and feature routing.
 */
export interface ExecutionContext {
  /**
   * Identifies the current acting user.
   */
  readonly userId: string;

  /**
   * Identifies the active tenant workspace.
   */
  readonly workspaceId: string;

  /**
   * Identifies the active project being edited or generated, if any.
   */
  readonly projectId?: string;

  /**
   * Active permission codes allowed for this identity context.
   */
  readonly permissions: ReadonlySet<string>;

  /**
   * Current user localization string (e.g., 'en-US', 'es-ES').
   */
  readonly locale: string;

  /**
   * Dynamic feature flag states mapped for the current tenant/user.
   */
  readonly featureFlags: ReadonlyMap<string, boolean>;

  /**
   * Active A/B or multivariate experiment variant IDs mapping this session.
   */
  readonly activeExperiments: ReadonlyMap<string, string>;

  /**
   * Maximum credits/budget allocated for AI operations under this session.
   */
  readonly aiCreditLimit?: number;

  /**
   * Geographical region code for residency routing policies.
   */
  readonly region?: string;
}

/**
 * Service locator / runtime coordinator helper.
 * Provides service lookup facades so classes do not directly instantiate singletons.
 */
export class RuntimeServiceLocator {
  private static instance: RuntimeServiceLocator | null = null;
  private services = new Map<string, any>();

  private constructor() {}

  public static getInstance(): RuntimeServiceLocator {
    if (!this.instance) {
      this.instance = new RuntimeServiceLocator();
    }
    return this.instance;
  }

  public registerService<T>(name: string, service: T): void {
    this.services.set(name, service);
  }

  public resolveService<T>(name: string): T {
    const service = this.services.get(name);
    if (!service) {
      throw new Error(`RuntimeServiceLocator: Service '${name}' not registered.`);
    }
    return service as T;
  }

  public clear(): void {
    this.services.clear();
  }
}
