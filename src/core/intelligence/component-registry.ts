import { ExecutionContext } from "../runtime/context";

/**
 * Component metadata definition for semantic mapping and lookup by intent.
 */
export interface ComponentSemanticInfo {
  readonly componentId: string;
  readonly name: string;
  readonly category: string; // HERO, NAVBAR, PRICING, TESTIMONIAL, FOOTER, FEATURES, FAQ
  readonly supportedGoals: string[]; // LEAD_CAPTURE, SALES, CONVERSION, BRAND_AWARENESS
  readonly targetAudience: string[]; // ENTERPRISE, DEVELOPER, B2C, SMB
  readonly styleVariant: string; // MINIMAL, LUXURY, EDITORIAL, MODERN_DARK
  readonly accessibilityRating: number; // 0 to 100
  readonly score?: number;
}

/**
 * Component Intelligence Platform (CIP) registry.
 * Maps semantic user/AI intent to concrete design system components with intent scoring algorithms.
 */
export class ComponentRegistry {
  private registry = new Map<string, ComponentSemanticInfo>();

  constructor() {
    this.seedBaselineCatalog();
  }

  public register(component: ComponentSemanticInfo): void {
    this.registry.set(component.componentId, component);
  }

  /**
   * Performs semantic query lookup against the registry metadata.
   */
  public queryByIntent(
    params: {
      category: string;
      goal?: string;
      audience?: string;
      style?: string;
    },
    context: ExecutionContext
  ): ComponentSemanticInfo[] {
    const { category, goal, audience, style } = params;
    const candidates = Array.from(this.registry.values());

    return candidates
      .filter((c) => {
        if (c.category.toUpperCase() !== category.toUpperCase()) return false;
        if (goal && !c.supportedGoals.includes(goal)) return false;
        if (audience && !c.targetAudience.includes(audience)) return false;
        if (style && c.styleVariant !== style) return false;
        return true;
      })
      .sort((a, b) => b.accessibilityRating - a.accessibilityRating);
  }

  /**
   * Evaluates natural language user/AI prompt to rank relevant component choices.
   */
  public recommendComponentsByPrompt(
    prompt: string,
    categoryFilter?: string
  ): ComponentSemanticInfo[] {
    const lower = prompt.toLowerCase();
    const candidates = Array.from(this.registry.values());

    const scored = candidates
      .filter((c) => !categoryFilter || c.category.toUpperCase() === categoryFilter.toUpperCase())
      .map((comp) => {
        let score = comp.accessibilityRating / 100; // Baseline accessibility weight

        // Category match weight
        if (lower.includes(comp.category.toLowerCase())) score += 3.0;

        // Goal match weights
        for (const goal of comp.supportedGoals) {
          if (lower.includes(goal.toLowerCase().replace("_", " "))) score += 2.0;
        }

        // Style match weights
        if (lower.includes(comp.styleVariant.toLowerCase())) score += 1.5;

        // Audience match weights
        for (const aud of comp.targetAudience) {
          if (lower.includes(aud.toLowerCase())) score += 1.0;
        }

        return { ...comp, score: Math.round(score * 100) / 100 };
      });

    return scored.sort((a, b) => (b.score || 0) - (a.score || 0));
  }

  /**
   * Seeds baseline standard UI components.
   */
  private seedBaselineCatalog(): void {
    const baselines: ComponentSemanticInfo[] = [
      {
        componentId: "hero-modern-conversion",
        name: "Modern Conversion Hero Section",
        category: "HERO",
        supportedGoals: ["LEAD_CAPTURE", "CONVERSION"],
        targetAudience: ["DEVELOPER", "SMB", "ENTERPRISE"],
        styleVariant: "MODERN_DARK",
        accessibilityRating: 98,
      },
      {
        componentId: "pricing-3tier-table",
        name: "Three-Tier Pricing Card Matrix",
        category: "PRICING",
        supportedGoals: ["SALES", "CONVERSION"],
        targetAudience: ["SMB", "ENTERPRISE", "B2C"],
        styleVariant: "MINIMAL",
        accessibilityRating: 95,
      },
      {
        componentId: "testimonial-social-proof",
        name: "Social Proof Quote Grid",
        category: "TESTIMONIAL",
        supportedGoals: ["BRAND_AWARENESS", "CONVERSION"],
        targetAudience: ["B2C", "SMB"],
        styleVariant: "EDITORIAL",
        accessibilityRating: 92,
      },
      {
        componentId: "features-bento-grid",
        name: "Bento Layout Feature Showcase",
        category: "FEATURES",
        supportedGoals: ["BRAND_AWARENESS", "LEAD_CAPTURE"],
        targetAudience: ["DEVELOPER", "ENTERPRISE"],
        styleVariant: "MODERN_DARK",
        accessibilityRating: 96,
      },
    ];

    for (const comp of baselines) {
      this.register(comp);
    }
  }
}
