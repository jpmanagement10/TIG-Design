import { RequirementSpecification } from "./requirement-engine";

export interface IntentClassification {
  taskMode: "COMPONENT" | "PAGE" | "IMAGE_CLONE" | "REFINE";
  executionMode: "NEW_DESIGN" | "REFINE" | "CLONE";
  targetComponent: string;
  isSingleComponentOnly: boolean;
}

export class IntentClassifier {
  /**
   * Classifies Task Mode and Execution Mode from RequirementSpecification.
   */
  public static classify(spec: RequirementSpecification): IntentClassification {
    if (spec.creationGoal === "REPLICATE_UI" || spec.screenshotUrl) {
      return {
        taskMode: "IMAGE_CLONE",
        executionMode: "CLONE",
        targetComponent: "GENERIC",
        isSingleComponentOnly: false,
      };
    }

    if (
      spec.creationGoal === "BANNER" ||
      spec.creationGoal === "LOGO" ||
      spec.creationGoal === "POPUP" ||
      spec.creationGoal === "CARD" ||
      spec.creationGoal === "COMPONENT"
    ) {
      return {
        taskMode: "COMPONENT",
        executionMode: "NEW_DESIGN",
        targetComponent: spec.targetComponent || "CTA",
        isSingleComponentOnly: true,
      };
    }

    if (spec.creationGoal === "EDIT") {
      return {
        taskMode: "REFINE",
        executionMode: "REFINE",
        targetComponent: spec.targetComponent || "GENERIC",
        isSingleComponentOnly: false,
      };
    }

    return {
      taskMode: "PAGE",
      executionMode: "NEW_DESIGN",
      targetComponent: "PAGE",
      isSingleComponentOnly: false,
    };
  }
}
