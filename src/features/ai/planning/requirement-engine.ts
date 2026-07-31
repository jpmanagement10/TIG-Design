export interface RequirementSpecification {
  creationGoal: "WEBSITE" | "COMPONENT" | "BANNER" | "LOGO" | "POPUP" | "CARD" | "REPLICATE_UI" | "EDIT";
  targetComponent?: "HERO" | "NAVBAR" | "CTA" | "BANNER" | "PRICING" | "FEATURE_GRID" | "TESTIMONIAL" | "FOOTER" | "LOGO" | "GENERIC";
  industry?: string;
  visualMood?: string;
  brandName?: string;
  targetAudience?: string;
  headline?: string;
  subheadline?: string;
  ctaText?: string;
  screenshotUrl?: string;
  customPromptText?: string;
}

export class RequirementEngine {
  /**
   * Converts raw wizard answers or chat prompt into a structured RequirementSpecification DTO.
   */
  public static buildSpecification(input: {
    promptText?: string;
    wizardAnswers?: Record<string, any>;
    attachedImage?: string | null;
  }): RequirementSpecification {
    const { promptText = "", wizardAnswers = {}, attachedImage = null } = input;
    const lower = promptText.toLowerCase();

    // 1. If an attached image exists, route to REPLICATE_UI requirement
    if (attachedImage) {
      return {
        creationGoal: "REPLICATE_UI",
        screenshotUrl: attachedImage,
        customPromptText: promptText || "Replicate visual layout from screenshot",
        visualMood: wizardAnswers.visualMood || "Match screenshot",
      };
    }

    // 2. Detect Creation Goal from prompt keywords or wizard category
    const categoryGoal = (wizardAnswers.categoryGoal || "").toUpperCase();

    if (categoryGoal === "BANNER" || lower.includes("banner") || lower.includes("announcement")) {
      return {
        creationGoal: "BANNER",
        targetComponent: "BANNER",
        headline: wizardAnswers.headline || promptText || "Special Announcement",
        ctaText: wizardAnswers.ctaText || "Claim Offer →",
        visualMood: wizardAnswers.visualMood || "glassmorphism",
        brandName: wizardAnswers.brandName || "Acme Brand",
      };
    }

    if (categoryGoal === "LOGO" || lower.includes("logo")) {
      return {
        creationGoal: "LOGO",
        targetComponent: "LOGO",
        brandName: wizardAnswers.brandName || promptText || "TigDesign",
        industry: wizardAnswers.industry || "Technology",
        visualMood: wizardAnswers.visualMood || "minimalist vector",
      };
    }

    if (lower.includes("pricing") || lower.includes("plan") || lower.includes("tier")) {
      return {
        creationGoal: "COMPONENT",
        targetComponent: "PRICING",
        headline: wizardAnswers.headline || "Transparent Enterprise Pricing",
        visualMood: wizardAnswers.visualMood || "dark-slate",
      };
    }

    if (lower.includes("hero")) {
      return {
        creationGoal: "COMPONENT",
        targetComponent: "HERO",
        headline: wizardAnswers.headline || promptText || "Build Production UI 10x Faster with AI",
        subheadline: wizardAnswers.subheadline || "Drag-and-drop spatial canvas engine with AI co-pilots.",
        ctaText: wizardAnswers.ctaText || "🚀 Start Free Trial",
        visualMood: wizardAnswers.visualMood || "dark-slate",
      };
    }

    if (lower.includes("feature") || lower.includes("grid")) {
      return {
        creationGoal: "COMPONENT",
        targetComponent: "FEATURE_GRID",
        headline: wizardAnswers.headline || "Engineered for Speed & Precision",
        visualMood: wizardAnswers.visualMood || "dark-slate",
      };
    }

    if (lower.includes("testimonial") || lower.includes("review")) {
      return {
        creationGoal: "COMPONENT",
        targetComponent: "TESTIMONIAL",
        headline: wizardAnswers.headline || "Loved by 10,000+ Designers & Product Teams",
        visualMood: wizardAnswers.visualMood || "dark-slate",
      };
    }

    if (lower.includes("navbar") || lower.includes("header")) {
      return {
        creationGoal: "COMPONENT",
        targetComponent: "NAVBAR",
        brandName: wizardAnswers.brandName || "TigDesign",
      };
    }

    if (lower.includes("footer")) {
      return {
        creationGoal: "COMPONENT",
        targetComponent: "FOOTER",
        brandName: wizardAnswers.brandName || "TigDesign AI, Inc.",
      };
    }

    // Default to WEBSITE mode if explicit landing page prompt or multi-section wizard request
    return {
      creationGoal: "WEBSITE",
      targetComponent: "GENERIC",
      brandName: wizardAnswers.brandName || "Acme Next",
      industry: wizardAnswers.industry || "Software & Technology",
      targetAudience: wizardAnswers.targetAudience || "Modern product teams",
      headline: wizardAnswers.headline || promptText || "Accelerate Your Product Engineering with AI",
      subheadline: wizardAnswers.subheadline || "Drag-and-drop spatial canvas engine with AI co-pilots and multi-resolution vector exports.",
      ctaText: wizardAnswers.ctaText || "Get Started Free",
      visualMood: wizardAnswers.visualMood || "dark-slate",
    };
  }
}
