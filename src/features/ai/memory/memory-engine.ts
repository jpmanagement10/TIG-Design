import { eq, and } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { brandProfiles, designTokens } from "@/db/schema";

export interface BrandProfileMemory {
  id?: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  toneOfVoice: string;
  customInstructions?: string | null;
}

export interface DesignTokenMemory {
  tokenGroup: string;
  tokenKey: string;
  tokenValue: string;
}

export class ProjectMemoryEngine {
  /**
   * Retrieve the active brand profile and design tokens for a workspace, falling back to clean defaults.
   */
  public static async getWorkspaceMemory(workspaceId?: string | null): Promise<{
    brandProfile: BrandProfileMemory;
    tokens: DesignTokenMemory[];
  }> {
    const defaultBrand: BrandProfileMemory = {
      name: "Default Modern Brand",
      primaryColor: "#3B82F6",
      secondaryColor: "#1E40AF",
      accentColor: "#F59E0B",
      headingFont: "Inter",
      bodyFont: "Inter",
      toneOfVoice: "Professional, clean, and modern",
    };

    if (!workspaceId) {
      return { brandProfile: defaultBrand, tokens: [] };
    }

    const [brand] = await db
      .select()
      .from(brandProfiles)
      .where(
        and(
          eq(brandProfiles.workspaceId, workspaceId),
          eq(brandProfiles.isDefault, true)
        )
      );

    const activeBrand: BrandProfileMemory = brand
      ? {
          id: brand.id,
          name: brand.name,
          primaryColor: brand.primaryColor || "#3B82F6",
          secondaryColor: brand.secondaryColor || "#1E40AF",
          accentColor: brand.accentColor || "#F59E0B",
          headingFont: brand.headingFont || "Inter",
          bodyFont: brand.bodyFont || "Inter",
          toneOfVoice: brand.toneOfVoice || "Professional and modern",
          customInstructions: brand.customInstructions,
        }
      : defaultBrand;

    const tokens = await db
      .select({
        tokenGroup: designTokens.tokenGroup,
        tokenKey: designTokens.tokenKey,
        tokenValue: designTokens.tokenValue,
      })
      .from(designTokens)
      .where(eq(designTokens.workspaceId, workspaceId));

    return {
      brandProfile: activeBrand,
      tokens,
    };
  }

  /**
   * Build an enriched System Prompt segment injecting Brand Rules, Design Tokens, and WCAG 2.2 AA standards.
   */
  public static async buildSystemContextPrompt(
    workspaceId?: string | null,
    extraContext?: string
  ): Promise<string> {
    const memory = await this.getWorkspaceMemory(workspaceId);
    const { brandProfile, tokens } = memory;

    const tokenSummary = tokens.length > 0
      ? tokens.map((t) => `- [${t.tokenGroup}] ${t.tokenKey}: ${t.tokenValue}`).join("\n")
      : "- [COLOR] primary: " + brandProfile.primaryColor + "\n- [COLOR] secondary: " + brandProfile.secondaryColor + "\n- [TYPOGRAPHY] heading: " + brandProfile.headingFont;

    return `
### PROJECT MEMORY & BRAND INSTRUCTIONS (SINGLE SOURCE OF TRUTH)
You are an expert AI Design Assistant in Tig Design OS. Every UI layout, wireframe, or copy generation MUST strictly comply with the following brand guidelines and design tokens:

#### 1. Brand Profile (${brandProfile.name})
- **Primary Color:** ${brandProfile.primaryColor}
- **Secondary Color:** ${brandProfile.secondaryColor}
- **Accent Color:** ${brandProfile.accentColor}
- **Heading Typography:** ${brandProfile.headingFont}
- **Body Typography:** ${brandProfile.bodyFont}
- **Tone of Voice:** ${brandProfile.toneOfVoice}
${brandProfile.customInstructions ? `- **Custom Brand Mandate:** ${brandProfile.customInstructions}\n` : ""}

#### 2. Design System Tokens
${tokenSummary}

#### 3. WCAG 2.2 AA Accessibility & Visual Excellence Mandate
- **Contrast Ratios:** Text must maintain at least 4.5:1 contrast against background fills.
- **Hierarchy:** Ensure clean semantic spacing (multiples of 4px/8px), consistent padding, and professional typography scales.
- **Tone & Copy:** All generated text must match the brand's exact tone of voice (${brandProfile.toneOfVoice}).

${extraContext ? `#### 4. Additional Task Context\n${extraContext}\n` : ""}
`.trim();
  }
}
