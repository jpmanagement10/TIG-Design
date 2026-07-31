import { DesignJSON } from "../domain/types";
import { DesignSystemsRuntime } from "../design-system/dsr";

export interface LayoutVariationResult {
  readonly variationId: string;
  readonly label: string;
  readonly design: DesignJSON;
}

/**
 * Generation Engine synthesizing multi-concept structural design layout variations.
 */
export class GenerationEngine {
  /**
   * Synthesizes multiple visual design variations from a base DesignJSON document.
   */
  public static synthesizeVariations(
    baseDesign: DesignJSON,
    count = 3
  ): LayoutVariationResult[] {
    const variations: LayoutVariationResult[] = [];
    const stylePresets = [
      { id: "dark-modern", label: "Modern Dark Theme", colorPrimary: "#3B82F6", colorBg: "#0F172A" },
      { id: "editorial-warm", label: "Editorial Warm Theme", colorPrimary: "#D97706", colorBg: "#FFFBEB" },
      { id: "minimal-clean", label: "Minimalist Light Theme", colorPrimary: "#10B981", colorBg: "#F8FAFC" },
    ];

    for (let i = 0; i < Math.min(count, stylePresets.length); i++) {
      const preset = stylePresets[i];
      const variationId = `variation-${i + 1}-${crypto.randomUUID().slice(0, 8)}`;

      // Clone design
      const clonedDesign: DesignJSON = JSON.parse(JSON.stringify(baseDesign));

      // Inject variation theme definition
      clonedDesign.themes[preset.id] = {
        id: preset.id,
        name: preset.label,
        palette: {
          "color.primary": preset.colorPrimary,
          "color.background": preset.colorBg,
        },
        typography: {
          "font.heading": "Inter",
        },
      };

      // Apply theme override
      const updatedDesign = DesignSystemsRuntime.applyThemeOverrides(clonedDesign, preset.id);

      variations.push({
        variationId,
        label: preset.label,
        design: updatedDesign,
      });
    }

    return variations;
  }
}
