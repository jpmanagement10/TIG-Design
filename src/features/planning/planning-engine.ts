import { CategoryDomain } from "@/db/schema";
import { AIGatewayService } from "@/features/ai/gateway/ai-gateway";
import { ModelRoutingEngine } from "@/features/ai/routing/model-router";
import { ProjectMemoryEngine } from "@/features/ai/memory/memory-engine";
import { CostAuditingEngine } from "@/features/ai/cost/cost-engine";
import { generateLayoutConcepts } from "@/features/ai/utils/concept-generator";

export interface ProjectBlueprint {
  id: string;
  projectName: string;
  categorySlug: string;
  brandStrategy: {
    audience: string;
    valueProposition: string;
    tone: string;
    colorPalette: {
      primary: string;
      secondary: string;
      accent: string;
      background: string;
      text: string;
    };
    typography: {
      heading: string;
      body: string;
    };
  };
  sitemap: Array<{
    id: string;
    name: string;
    slug: string;
    purpose: string;
    sections: Array<string>;
  }>;
  designBrief: {
    summary: string;
    keyConversionGoals: Array<string>;
    layoutGuidelines: Array<string>;
  };
  layoutConcepts: Array<{
    versionNumber: number;
    conceptName: string;
    description: string;
    layoutJson: string;
  }>;
}

export interface PlanningRequest {
  userId?: string;
  workspaceId?: string | null;
  categoryId?: string;
  categoryName: string;
  categorySlug: string;
  domain?: string | CategoryDomain;
  defaultWidth?: number;
  defaultHeight?: number;
  wizardAnswers: Record<string, any>;
}

export class ProjectPlanningEngine {
  /**
   * Synthesizes a comprehensive Project Blueprint (Brand Strategy, Sitemap, Design Brief & 3 Layout Concepts)
   * using a Multi-Agent AI planning pipeline routed via the AI Gateway.
   */
  static async synthesizeBlueprint(request: PlanningRequest): Promise<ProjectBlueprint> {
    const {
      userId = "anonymous",
      workspaceId = null,
      categoryName,
      categorySlug,
      domain = "landing-page",
      defaultWidth = 1440,
      defaultHeight = 2400,
      wizardAnswers,
    } = request;

    // 1. Build rich Project Memory context (Brand colors, typography scales, contrast rules)
    const systemMemory = await ProjectMemoryEngine.buildSystemContextPrompt(
      workspaceId,
      `Multi-Agent Project Blueprint Synthesis for ${categoryName}`
    );

    // 2. Resolve AI model route for WIREFRAME_PLANNING task
    const routePlan = await ModelRoutingEngine.resolveRoute("WIREFRAME_PLANNING");

    const promptText = `Synthesize a comprehensive digital product blueprint for category "${categoryName}" (${domain}).
User Requirement Answers: ${JSON.stringify(wizardAnswers, null, 2)}

Return valid JSON adhering strictly to this schema:
{
  "projectName": "string",
  "brandStrategy": {
    "audience": "string",
    "valueProposition": "string",
    "tone": "string",
    "colorPalette": { "primary": "#hex", "secondary": "#hex", "accent": "#hex", "background": "#hex", "text": "#hex" },
    "typography": { "heading": "font family", "body": "font family" }
  },
  "sitemap": [
    { "id": "page-1", "name": "Home", "slug": "/", "purpose": "Main conversion hub", "sections": ["Hero", "Features", "Pricing", "FAQ"] }
  ],
  "designBrief": {
    "summary": "string",
    "keyConversionGoals": ["string"],
    "layoutGuidelines": ["string"]
  }
}`;

    const primaryReq = {
      ...routePlan.primaryRequest,
      messages: [
        { role: "system" as const, content: `${systemMemory}\nYou are the Chief AI Product Architect and UX Strategist.` },
        { role: "user" as const, content: promptText },
      ],
      prompt: promptText,
      inputPayload: { wizardAnswers, categoryName },
    };

    const fallbackReq = routePlan.fallbackRequest
      ? {
          ...routePlan.fallbackRequest,
          messages: [
            { role: "system" as const, content: `${systemMemory}\nYou are the Chief AI Product Architect.` },
            { role: "user" as const, content: promptText },
          ],
          prompt: promptText,
        }
      : undefined;

    // 3. Execute via AI Gateway
    const gatewayResponse = await AIGatewayService.execute(primaryReq, fallbackReq);

    // 4. Audit tokens & deduct zero credits here (credit cost deducted at API layer)
    if (userId && userId !== "anonymous") {
      await CostAuditingEngine.recordUsageAndDeductCredits({
        userId,
        workspaceId,
        providerSlug: gatewayResponse.providerSlug,
        modelIdentifier: gatewayResponse.modelIdentifier,
        promptTokens: gatewayResponse.promptTokens,
        completionTokens: gatewayResponse.completionTokens,
        totalTokens: gatewayResponse.totalTokens,
        creditCost: 0,
        transactionDescription: `AI Project Blueprint Synthesis (${categoryName})`,
        cachedResponse: gatewayResponse.cached,
      }).catch((e) => console.error("Planning audit error:", e));
    }

    // 5. Parse output JSON or fallback cleanly
    let parsedStrategy: any = null;
    if (gatewayResponse.outputJson && typeof gatewayResponse.outputJson === "object") {
      parsedStrategy = gatewayResponse.outputJson;
    } else if (gatewayResponse.outputText) {
      try {
        const cleanJson = gatewayResponse.outputText.replace(/```json/g, "").replace(/```/g, "").trim();
        parsedStrategy = JSON.parse(cleanJson);
      } catch (e) {
        console.warn("Failed to parse blueprint strategy JSON text:", e);
      }
    }

    // Default Brand Strategy fallback
    const brandStrategy = parsedStrategy?.brandStrategy || {
      audience: wizardAnswers.audience || "Modern digital teams & decision makers",
      valueProposition: wizardAnswers.valueProp || wizardAnswers.headline || `High-performance ${categoryName} solution`,
      tone: wizardAnswers.styleVibe || wizardAnswers.tone || "Professional, modern, and trustworthy",
      colorPalette: {
        primary: wizardAnswers.primaryColor || "#2563eb",
        secondary: wizardAnswers.secondaryColor || "#1e293b",
        accent: wizardAnswers.accentColor || "#38bdf8",
        background: "#ffffff",
        text: "#0f172a",
      },
      typography: {
        heading: "Outfit",
        body: "Inter",
      },
    };

    const sitemap = Array.isArray(parsedStrategy?.sitemap) && parsedStrategy.sitemap.length > 0
      ? parsedStrategy.sitemap
      : [
          {
            id: "page-1",
            name: "Home / Landing",
            slug: "/",
            purpose: "Primary conversion hub and feature showcase",
            sections: ["Navigation", "Hero Section", "Value Grid", "Social Proof / Testimonials", "Conversion CTA", "Footer"],
          },
          {
            id: "page-2",
            name: "Features / Platform",
            slug: "/features",
            purpose: "Detailed capability deep-dive",
            sections: ["Header", "Interactive Feature Matrix", "Use Cases", "FAQ", "Footer"],
          },
          {
            id: "page-3",
            name: "Pricing / Plans",
            slug: "/pricing",
            purpose: "Transparent enterprise subscription tiers",
            sections: ["Header", "Pricing Cards", "Feature Comparison Table", "Enterprise Contact CTA", "Footer"],
          },
        ];

    const designBrief = parsedStrategy?.designBrief || {
      summary: `Comprehensive digital design strategy tailored for ${categoryName}. Prioritizes clear visual hierarchy, accessible contrast ratios, and conversion-optimized CTA placement across mobile and desktop viewports.`,
      keyConversionGoals: [
        "Maximize primary CTA click-through rate on the hero section",
        "Establish immediate brand credibility through structured social proof",
        "Guide users effortlessly along a frictionless signup/inquiry funnel",
      ],
      layoutGuidelines: [
        "Use 8pt grid spacing and clean 12-column responsive layout boundaries",
        "Maintain WCAG 2.2 AA text contrast across all color combinations",
        "Enforce consistent typography scaling (48px H1, 32px H2, 18px Body)",
      ],
    };

    // 6. Generate 3 Concept Layouts (Concept A: Clean/Tech, Concept B: Dark/Glassmorphic, Concept C: High-Impact Editorial)
    const rawConcepts = generateLayoutConcepts({
      categoryName,
      categorySlug,
      domain: (domain as CategoryDomain) || "landing-page",
      width: defaultWidth,
      height: defaultHeight,
      answers: {
        ...wizardAnswers,
        _systemContext: systemMemory,
        _brandStrategy: brandStrategy,
      },
    });

    const layoutConcepts = rawConcepts.map((concept) => ({
      versionNumber: concept.versionNumber,
      conceptName: concept.title,
      description: concept.description,
      layoutJson: concept.layoutJson,
    }));

    return {
      id: crypto.randomUUID(),
      projectName: parsedStrategy?.projectName || wizardAnswers.brandName || `${categoryName} Project`,
      categorySlug,
      brandStrategy,
      sitemap,
      designBrief,
      layoutConcepts,
    };
  }
}
