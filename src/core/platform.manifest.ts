/**
 * Structured runtime platform manifest describing active schemas,
 * module bindings, and capability versions for this release instance.
 */
export interface PlatformManifest {
  readonly platformVersion: string;
  readonly releaseDate: string;
  readonly schemas: {
    readonly dslVersion: string;
    readonly designJsonVersion: string;
    readonly eventSchemaVersion: string;
  };
  readonly activeModules: string[];
  readonly capabilities: Array<{
    readonly code: string;
    readonly version: string;
  }>;
}

/**
 * Operating system descriptor for the Creative Platform.
 */
export const PlatformManifestConfig: PlatformManifest = {
  platformVersion: "1.0.0-GA",
  releaseDate: "2026-07-17",
  schemas: {
    dslVersion: "1.0",
    designJsonVersion: "1.0-ECS",
    eventSchemaVersion: "1.2",
  },
  activeModules: [
    "ai-gateway",
    "compiler",
    "editor-os",
    "design-systems-runtime",
    "publishing-delivery",
  ],
  capabilities: [
    { code: "discover", version: "1.0" },
    { code: "plan", version: "1.0" },
    { code: "generate", version: "1.0" },
    { code: "refine", version: "1.0" },
    { code: "evaluate", version: "1.0" },
    { code: "publish", version: "1.0" },
  ],
};
