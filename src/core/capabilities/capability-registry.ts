import { ExecutionContext } from "../runtime/context";

/**
 * Metadata descriptor for a platform capability.
 */
export interface CapabilityInfo {
  readonly code: string;
  readonly version: string;
  readonly permissionsRequired: string[];
}

/**
 * Registry of capabilities exposed by platform modules.
 * Ensures routing and execution are governed by capability mapping and user permissions.
 */
export class CapabilityRegistry {
  private registry = new Map<string, CapabilityInfo>();

  /**
   * Register a capability descriptor.
   */
  public register(info: CapabilityInfo): void {
    if (this.registry.has(info.code)) {
      throw new Error(`CapabilityRegistry: Code '${info.code}' is already registered.`);
    }
    this.registry.set(info.code, info);
  }

  /**
   * Retrieve a capability descriptor by code.
   */
  public resolve(code: string): CapabilityInfo | null {
    return this.registry.get(code) || null;
  }

  /**
   * Discovers all capabilities that are registered.
   */
  public discover(): CapabilityInfo[] {
    return Array.from(this.registry.values());
  }

  /**
   * Verify if the given execution context is permitted to execute this capability.
   */
  public verifyAccess(code: string, context: ExecutionContext): boolean {
    const capability = this.resolve(code);
    if (!capability) {
      return false;
    }

    // Zero-trust verification: user must own all required permissions
    for (const permission of capability.permissionsRequired) {
      if (!context.permissions.has(permission)) {
        return false;
      }
    }

    return true;
  }
}
