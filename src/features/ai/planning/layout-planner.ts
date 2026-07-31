import { RequirementSpecification } from "./requirement-engine";
import { IntentClassification } from "./intent-classifier";

export interface CanvasDimensions {
  width: number;
  height: number;
}

export interface DesignPlan {
  canvas: CanvasDimensions;
  sections: Array<{
    type: string;
    variant: string;
    estimatedHeight: number;
  }>;
  grid: {
    columns: number;
    gap: number;
    padding: number;
  };
}

export class LayoutPlanner {
  /**
   * Generates a structural Layout DesignPlan based on IntentClassification and RequirementSpecification.
   */
  public static plan(intent: IntentClassification, spec: RequirementSpecification): DesignPlan {
    const componentType = (intent.targetComponent || "GENERIC").toUpperCase();

    // 1. COMPONENT Mode Layout Planning
    if (intent.taskMode === "COMPONENT") {
      switch (componentType) {
        case "BANNER":
          return {
            canvas: { width: 1200, height: 400 },
            sections: [{ type: "CTA", variant: "cta-banner-glass", estimatedHeight: 280 }],
            grid: { columns: 12, gap: 16, padding: 32 },
          };
        case "LOGO":
          return {
            canvas: { width: 512, height: 512 },
            sections: [{ type: "LOGO", variant: "logo-text", estimatedHeight: 120 }],
            grid: { columns: 4, gap: 8, padding: 16 },
          };
        case "PRICING":
          return {
            canvas: { width: 960, height: 580 },
            sections: [{ type: "PRICING", variant: "pricing-3tier", estimatedHeight: 540 }],
            grid: { columns: 3, gap: 24, padding: 32 },
          };
        case "HERO":
          return {
            canvas: { width: 960, height: 520 },
            sections: [{ type: "HERO", variant: "hero-bento-split", estimatedHeight: 480 }],
            grid: { columns: 12, gap: 24, padding: 48 },
          };
        case "FEATURE_GRID":
        case "FEATURES":
          return {
            canvas: { width: 960, height: 480 },
            sections: [{ type: "FEATURE_GRID", variant: "feature-bento-grid", estimatedHeight: 440 }],
            grid: { columns: 12, gap: 20, padding: 32 },
          };
        case "TESTIMONIAL":
          return {
            canvas: { width: 960, height: 380 },
            sections: [{ type: "TESTIMONIAL", variant: "testimonial-masonry", estimatedHeight: 340 }],
            grid: { columns: 3, gap: 24, padding: 32 },
          };
        case "NAVBAR":
        case "HEADER":
          return {
            canvas: { width: 960, height: 100 },
            sections: [{ type: "NAVBAR", variant: "navbar-saas-glass", estimatedHeight: 64 }],
            grid: { columns: 12, gap: 16, padding: 16 },
          };
        case "FOOTER":
          return {
            canvas: { width: 960, height: 280 },
            sections: [{ type: "FOOTER", variant: "footer-4col", estimatedHeight: 240 }],
            grid: { columns: 4, gap: 32, padding: 40 },
          };
        default:
          return {
            canvas: { width: 960, height: 360 },
            sections: [{ type: "CTA", variant: "cta-banner-glass", estimatedHeight: 280 }],
            grid: { columns: 12, gap: 16, padding: 32 },
          };
      }
    }

    // 2. PAGE Mode Layout Planning (Full Multi-Section Landing Page Artboard)
    return {
      canvas: { width: 1160, height: 2200 },
      sections: [
        { type: "NAVBAR", variant: "navbar-saas-glass", estimatedHeight: 64 },
        { type: "HERO", variant: "hero-bento-split", estimatedHeight: 480 },
        { type: "FEATURE_GRID", variant: "feature-bento-grid", estimatedHeight: 440 },
        { type: "PRICING", variant: "pricing-3tier", estimatedHeight: 540 },
        { type: "FOOTER", variant: "footer-4col", estimatedHeight: 240 },
      ],
      grid: { columns: 12, gap: 32, padding: 64 },
    };
  }
}
