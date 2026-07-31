import { PlatformKernel } from "../kernel/platform-kernel";
import { TelemetryLogger } from "../logging/telemetry";
import { DesignCompiler } from "../ai/dsl-compiler";
import { SqlProjectRepository } from "@/modules/storage/project-repository";
import { ConcreteAIGateway } from "@/modules/ai/gateway-impl";
import { PluginSandboxManager } from "../plugins/sandbox-manager";

// Keep singleton instance in server memory
let cachedServerKernel: PlatformKernel | null = null;

/**
 * Bootstraps and retrieves the server-side PlatformKernel instance.
 * Ensures services like compilation, analytics, and trace loggers are initialized.
 */
export async function getServerKernel(): Promise<PlatformKernel> {
  if (cachedServerKernel) {
    return cachedServerKernel;
  }

  const kernel = new PlatformKernel();

  // 1. Register server-side capabilities
  const telemetry = new TelemetryLogger();
  kernel.container.register("Telemetry", telemetry);

  const compiler = new DesignCompiler();
  kernel.container.register("Compiler", compiler);

  const projectRepo = new SqlProjectRepository();
  kernel.container.register("ProjectRepository", projectRepo);

  const aiGateway = new ConcreteAIGateway();
  kernel.container.register("AIGateway", aiGateway);

  const pluginManager = new PluginSandboxManager();
  kernel.container.register("PluginSandboxManager", pluginManager);

  // 2. Startup kernel lifecycle
  await kernel.startup();

  cachedServerKernel = kernel;
  return kernel;
}
