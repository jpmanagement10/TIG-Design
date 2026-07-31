import { ModelRoutingEngine, ResolvedRoutePlan } from "./model-router";

export type AICapability = "VISION" | "STRUCTURED_JSON" | "CODE_GEN" | "REASONING";

export class CapabilityRouter {
  /**
   * Resolves optimal route based on required capability and provider health.
   */
  public static async routeByCapability(capability: AICapability): Promise<ResolvedRoutePlan> {
    switch (capability) {
      case "VISION":
        return ModelRoutingEngine.resolveRoute("UI_GENERATION_IMAGE");
      case "STRUCTURED_JSON":
        return ModelRoutingEngine.resolveRoute("UI_GENERATION");
      case "CODE_GEN":
        return ModelRoutingEngine.resolveRoute("CODE_GENERATION");
      case "REASONING":
      default:
        return ModelRoutingEngine.resolveRoute("ORCHESTRATION");
    }
  }
}
