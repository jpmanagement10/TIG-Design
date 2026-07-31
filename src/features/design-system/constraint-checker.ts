import { eq } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { designConstraintRules } from "@/db/schema";
import { ResolvedDesignTokens } from "./token-engine";

export interface ConstraintViolation {
  ruleType: string;
  message: string;
  severity: "error" | "warning";
  details?: any;
}

export class ConstraintChecker {
  /**
   * Calculates relative luminance of an RGB/HEX color for WCAG 2.2 AA contrast checks.
   */
  static getRelativeLuminance(hex: string): number {
    const cleanHex = hex.replace("#", "").padEnd(6, "0");
    const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
    const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
    const b = parseInt(cleanHex.substring(4, 6), 16) / 255;

    const adjust = (channel: number) =>
      channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);

    return 0.2126 * adjust(r) + 0.7152 * adjust(g) + 0.0722 * adjust(b);
  }

  /**
   * Calculates exact contrast ratio between two hex colors according to WCAG 2.2 specs.
   */
  static checkContrastRatio(colorHex1: string, colorHex2: string): {
    ratio: number;
    passesAA: boolean;
    passesAAA: boolean;
  } {
    try {
      const l1 = this.getRelativeLuminance(colorHex1);
      const l2 = this.getRelativeLuminance(colorHex2);
      const lighter = Math.max(l1, l2);
      const darker = Math.min(l1, l2);
      const ratio = Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));

      return {
        ratio,
        passesAA: ratio >= 4.5,
        passesAAA: ratio >= 7.0,
      };
    } catch {
      return { ratio: 4.5, passesAA: true, passesAAA: false };
    }
  }

  /**
   * Fetches active design constraint rules for a workspace from `designConstraintRules`.
   */
  static async getWorkspaceRules(workspaceId?: string | null) {
    if (!workspaceId) return [];
    return await db
      .select()
      .from(designConstraintRules)
      .where(eq(designConstraintRules.workspaceId, workspaceId));
  }

  /**
   * Validates a semantic node or entire tree against active design constraints.
   * Checks WCAG contrast minimums, font count limits, and color variety limits.
   */
  static async validateSemanticTree(
    treeNodes: Array<any>,
    tokens: ResolvedDesignTokens,
    workspaceId?: string | null
  ): Promise<ConstraintViolation[]> {
    const violations: ConstraintViolation[] = [];
    const rules = await this.getWorkspaceRules(workspaceId);

    // Default rules if no database rules configured
    let minContrast = 4.5;
    let maxFontCount = 3;
    let maxColorCount = 6;

    for (const rule of rules) {
      if (!rule.isActive) continue;
      try {
        const parsed = JSON.parse(rule.ruleValueJson);
        if (rule.ruleType === "CONTRAST_MIN" && typeof parsed.minRatio === "number") {
          minContrast = parsed.minRatio;
        } else if (rule.ruleType === "FONT_MAX_COUNT" && typeof parsed.maxCount === "number") {
          maxFontCount = parsed.maxCount;
        } else if (rule.ruleType === "COLOR_MAX_COUNT" && typeof parsed.maxCount === "number") {
          maxColorCount = parsed.maxCount;
        }
      } catch (e) {
        console.warn("Failed to parse constraint rule json:", e);
      }
    }

    // Collect fonts & colors across all nodes
    const fontsUsed = new Set<string>();
    const colorsUsed = new Set<string>();

    const traverse = (node: any) => {
      const props = typeof node.semanticPropsJson === "string"
        ? (() => { try { return JSON.parse(node.semanticPropsJson); } catch { return {}; } })()
        : node.semanticPropsJson || {};

      if (props.fontFamily) fontsUsed.add(props.fontFamily);
      if (props.fill && props.fill.startsWith("#")) colorsUsed.add(props.fill);
      if (props.color && props.color.startsWith("#")) colorsUsed.add(props.color);
      if (props.backgroundColor && props.backgroundColor.startsWith("#")) colorsUsed.add(props.backgroundColor);

      // Contrast check if node has both text color and background color
      const textColor = props.color || props.fill;
      const bgColor = props.backgroundColor || props.bg;
      if (textColor && bgColor && textColor.startsWith("#") && bgColor.startsWith("#")) {
        const check = this.checkContrastRatio(textColor, bgColor);
        if (check.ratio < minContrast) {
          violations.push({
            ruleType: "CONTRAST_MIN",
            message: `WCAG Contrast violation on node "${node.nodeName}": ratio ${check.ratio}:1 is below required minimum ${minContrast}:1 (${textColor} vs ${bgColor})`,
            severity: "error",
            details: { nodeId: node.id, nodeName: node.nodeName, ratio: check.ratio, textColor, bgColor },
          });
        }
      }

      if (Array.isArray(node.children)) {
        node.children.forEach(traverse);
      }
    };

    treeNodes.forEach(traverse);

    if (fontsUsed.size > maxFontCount) {
      violations.push({
        ruleType: "FONT_MAX_COUNT",
        message: `Design constraint violation: ${fontsUsed.size} distinct font families used across document tree (exceeds limit of ${maxFontCount}: ${Array.from(fontsUsed).join(", ")})`,
        severity: "warning",
        details: { fonts: Array.from(fontsUsed), limit: maxFontCount },
      });
    }

    if (colorsUsed.size > maxColorCount) {
      violations.push({
        ruleType: "COLOR_MAX_COUNT",
        message: `Design constraint violation: ${colorsUsed.size} distinct hardcoded hex colors used across document tree (exceeds limit of ${maxColorCount}). Consider standardizing with design tokens.`,
        severity: "warning",
        details: { colors: Array.from(colorsUsed), limit: maxColorCount },
      });
    }

    return violations;
  }
}
