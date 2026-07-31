import { RequirementSpecification } from "./requirement-engine";
import { IntentClassification } from "./intent-classifier";
import { DesignPlan } from "./layout-planner";
import { ComponentSlotData } from "@/core/components/component-registry";

export interface CompiledSectionSpec {
  type: string;
  variant: string;
  data: ComponentSlotData;
}

export interface DesignSpecification {
  taskMode: "COMPONENT" | "PAGE" | "IMAGE_CLONE" | "REFINE";
  executionMode: "NEW_DESIGN" | "REFINE" | "CLONE";
  canvas: { width: number; height: number };
  themeId: string;
  sections: CompiledSectionSpec[];
}

export class ComponentPlanner {
  /**
   * Compiles the structural DesignPlan and RequirementSpecification into a complete DesignSpecification.
   */
  public static compileSpecification(
    intent: IntentClassification,
    spec: RequirementSpecification,
    plan: DesignPlan
  ): DesignSpecification {
    const themeId = spec.visualMood || "dark-slate";

    const compiledSections: CompiledSectionSpec[] = plan.sections.map((sec) => {
      const slotData: ComponentSlotData = {
        badge: "✨ AI SPATIAL CANVAS ENGINE",
        headline: spec.headline || `${spec.brandName || "Acme"} ${sec.type}`,
        subheadline: spec.subheadline || "Drag-and-drop spatial canvas engine with AI co-pilots and multi-resolution vector exports.",
        primaryCta: spec.ctaText || "🚀 Start Building Free",
        secondaryCta: "📖 View Docs",
        price: "$29",
      };

      return {
        type: sec.type,
        variant: sec.variant,
        data: slotData,
      };
    });

    return {
      taskMode: intent.taskMode,
      executionMode: intent.executionMode,
      canvas: plan.canvas,
      themeId,
      sections: compiledSections,
    };
  }
}
