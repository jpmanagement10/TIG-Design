import { ComponentSlotData } from "@/core/components/component-registry";

export interface SemanticSectionIntent {
  type: "HERO" | "FEATURE_GRID" | "PRICING" | "TESTIMONIAL" | "NAVBAR" | "FOOTER" | "CTA" | "STATS" | "MOBILE_SCREEN" | "SOCIAL_CARD" | "GENERIC";
  variant?: string;
  themeId?: string;
  data: ComponentSlotData;
}

export interface SemanticLayoutIntent {
  taskMode: "PAGE" | "COMPONENT" | "IMAGE_CLONE";
  themeId: string;
  sections: SemanticSectionIntent[];
}

export class SemanticIntentParser {
  /**
   * System Prompt instructing AI to classify request mode and pick pattern variants.
   */
  public static getSystemPrompt(): string {
    return `
You are the Lead TigDesign UI/UX Pattern Curator.
Your role is to analyze user prompts and output a clean SEMANTIC INTENT JSON object selecting optimal curated UI pattern variants.

OPERATING MODES:
- "COMPONENT": Use when the user requests a single isolated UI element/section (e.g. "Create a banner", "Add pricing card", "Hero section", "Navbar").
- "PAGE": Use ONLY when the user requests a complete webpage, artboard, or multi-section landing page (e.g. "Build a full landing page", "Create a website").
- "IMAGE_CLONE": Use when an image screenshot or wireframe attachment is provided.

GUARDRAILS:
1. If taskMode is "COMPONENT", return ONLY 1 section object in the "sections" array. Do NOT generate navbar, footer, features, or pricing unless explicitly requested.
2. Select optimal pattern variant ID for the section.

CURATED PATTERN CATALOG VARIANT IDs:
- HERO: "hero-bento-split" (default), "hero-centered-glow", "hero-minimal-glass"
- FEATURE_GRID: "feature-bento-grid" (default), "feature-cards-3col"
- PRICING: "pricing-3tier" (default), "pricing-highlight-card"
- TESTIMONIAL: "testimonial-masonry" (default), "testimonial-hero-quote"
- CTA: "cta-banner-glass"
- NAVBAR: "navbar-saas-glass"
- FOOTER: "footer-4col"

Return ONLY a JSON object (enclosed in \`\`\`json ... \`\`\`) matching this schema:
{
  "taskMode": "COMPONENT" | "PAGE" | "IMAGE_CLONE",
  "themeId": "dark-slate" | "midnight-cyan" | "glass-dark",
  "sections": [
    {
      "type": "NAVBAR" | "HERO" | "FEATURE_GRID" | "PRICING" | "TESTIMONIAL" | "CTA" | "FOOTER",
      "variant": "hero-bento-split" | "feature-bento-grid" | "pricing-3tier" | "testimonial-masonry" | "navbar-saas-glass" | "footer-4col",
      "data": {
        "badge": "Short badge pill text",
        "headline": "Bold high-converting headline",
        "subheadline": "Compelling subheadline explanation",
        "primaryCta": "Button label text",
        "secondaryCta": "Secondary button label text",
        "price": "$49"
      }
    }
  ]
}
    `.trim();
  }

  /**
   * Parse raw LLM output into validated SemanticLayoutIntent.
   */
  public static parse(rawText: string, defaultPromptText: string): SemanticLayoutIntent {
    let jsonMatch = rawText.match(/```json\s*([\s\S]*?)\s*```/);
    let parsed: any = null;

    if (jsonMatch && jsonMatch[1]) {
      try {
        parsed = JSON.parse(jsonMatch[1]);
      } catch (e) {
        console.warn("Failed to parse JSON from markdown block.");
      }
    }

    if (!parsed && rawText.trim().startsWith("{")) {
      try {
        parsed = JSON.parse(rawText.trim());
      } catch (e) {
        console.warn("Direct JSON parse failed.");
      }
    }

    if (parsed && Array.isArray(parsed.sections) && parsed.sections.length > 0) {
      const lower = defaultPromptText.toLowerCase();
      const isSingleComponentRequest = !lower.includes("full page") && !lower.includes("landing page") && !lower.includes("website") && !lower.includes("artboard");
      
      const taskMode = parsed.taskMode || (isSingleComponentRequest && parsed.sections.length === 1 ? "COMPONENT" : "PAGE");

      return {
        taskMode,
        themeId: parsed.themeId || "dark-slate",
        sections: parsed.sections.map((sec: any) => ({
          type: (sec.type || "GENERIC").toUpperCase() as any,
          variant: sec.variant || "default",
          themeId: sec.themeId || parsed.themeId || "dark-slate",
          data: sec.data || {},
        })),
      };
    }

    return SemanticIntentParser.deriveFallbackIntent(defaultPromptText);
  }

  /**
   * Fallback Intent Generator analyzing prompt intent for COMPONENT vs PAGE mode.
   */
  public static deriveFallbackIntent(promptText: string): SemanticLayoutIntent {
    const lower = (promptText || "").toLowerCase();
    const title = promptText && promptText.length > 3 ? promptText : "Accelerate Your Product Engineering with AI";

    // 1. BANNER / CTA COMPONENT
    if (lower.includes("banner") || lower.includes("cta") || lower.includes("announcement")) {
      return {
        taskMode: "COMPONENT",
        themeId: "dark-slate",
        sections: [
          {
            type: "CTA",
            variant: "cta-banner-glass",
            data: {
              headline: title,
              subheadline: "High-impact conversion banner synthesized cleanly for your spatial layout.",
              primaryCta: "🚀 Claim Special Offer",
            },
          },
        ],
      };
    }

    // 2. HERO COMPONENT
    if (lower.includes("hero")) {
      return {
        taskMode: "COMPONENT",
        themeId: "dark-slate",
        sections: [
          {
            type: "HERO",
            variant: "hero-bento-split",
            data: {
              badge: "✨ AI SPATIAL CANVAS ENGINE",
              headline: title,
              subheadline: "Drag-and-drop spatial canvas engine with AI co-pilots, live code handoff, and multi-resolution vector exports.",
              primaryCta: "🚀 Start Building Free",
              secondaryCta: "📖 View Docs",
            },
          },
        ],
      };
    }

    // 3. PRICING COMPONENT
    if (lower.includes("pricing") || lower.includes("plan") || lower.includes("tier")) {
      return {
        taskMode: "COMPONENT",
        themeId: "dark-slate",
        sections: [
          {
            type: "PRICING",
            variant: "pricing-3tier",
            data: {
              headline: "Transparent Enterprise Pricing",
            },
          },
        ],
      };
    }

    // 4. FEATURE GRID COMPONENT
    if (lower.includes("feature") || lower.includes("grid") || lower.includes("card")) {
      return {
        taskMode: "COMPONENT",
        themeId: "dark-slate",
        sections: [
          {
            type: "FEATURE_GRID",
            variant: "feature-bento-grid",
            data: {
              headline: "Engineered for Speed & Precision",
            },
          },
        ],
      };
    }

    // 5. TESTIMONIAL COMPONENT
    if (lower.includes("testimonial") || lower.includes("review") || lower.includes("customer")) {
      return {
        taskMode: "COMPONENT",
        themeId: "dark-slate",
        sections: [
          {
            type: "TESTIMONIAL",
            variant: "testimonial-masonry",
            data: {
              headline: "Loved by 10,000+ Designers & Product Teams",
            },
          },
        ],
      };
    }

    // 6. NAVBAR COMPONENT
    if (lower.includes("navbar") || lower.includes("nav") || lower.includes("header")) {
      return {
        taskMode: "COMPONENT",
        themeId: "dark-slate",
        sections: [
          {
            type: "NAVBAR",
            variant: "navbar-saas-glass",
            data: {},
          },
        ],
      };
    }

    // 7. FOOTER COMPONENT
    if (lower.includes("footer")) {
      return {
        taskMode: "COMPONENT",
        themeId: "dark-slate",
        sections: [
          {
            type: "FOOTER",
            variant: "footer-4col",
            data: {},
          },
        ],
      };
    }

    // Default: PAGE mode (full landing page) if explicit website/page prompt or unspecific prompt
    return {
      taskMode: "PAGE",
      themeId: "dark-slate",
      sections: [
        {
          type: "NAVBAR",
          variant: "navbar-saas-glass",
          data: {},
        },
        {
          type: "HERO",
          variant: "hero-bento-split",
          data: {
            badge: "✨ AI SPATIAL CANVAS ENGINE",
            headline: title,
            subheadline: "Drag-and-drop spatial canvas engine with AI co-pilots, live code handoff, and multi-resolution vector exports.",
            primaryCta: "🚀 Start Building Free",
            secondaryCta: "📖 View Docs",
          },
        },
        {
          type: "FEATURE_GRID",
          variant: "feature-bento-grid",
          data: {
            headline: "Engineered for Speed & Precision",
          },
        },
        {
          type: "PRICING",
          variant: "pricing-3tier",
          data: {},
        },
        {
          type: "FOOTER",
          variant: "footer-4col",
          data: {},
        },
      ],
    };
  }
}
