import { ExecutionContext } from "../runtime/context";
import { DesignJSON } from "../domain/types";

/**
 * Result returned by the Policy Engine evaluation hooks.
 */
export interface PolicyResult {
  readonly allowed: boolean;
  readonly reason?: string;
  readonly severity?: "ERROR" | "WARNING" | "INFO";
}

/**
 * Standard policy interface designed for zero-trust authorization checks,
 * design constraints check, or workspace compliance rules.
 */
export interface Policy<TContext> {
  readonly name: string;
  evaluate(context: TContext): Promise<PolicyResult>;
}

/**
 * Helper to parse hex color code strings to RGB bounds.
 */
function parseHexColor(hex: string): { r: number; g: number; b: number } | null {
  const cleanHex = hex.trim().replace("#", "");
  if (cleanHex.length === 3) {
    const r = parseInt(cleanHex[0] + cleanHex[0], 16);
    const g = parseInt(cleanHex[1] + cleanHex[1], 16);
    const b = parseInt(cleanHex[2] + cleanHex[2], 16);
    return { r, g, b };
  }
  const match = cleanHex.match(/.{1,2}/g);
  if (!match || match.length !== 3) return null;
  return {
    r: parseInt(match[0], 16),
    g: parseInt(match[1], 16),
    b: parseInt(match[2], 16),
  };
}

/**
 * Calculates relative luminance from color hex code.
 */
function getRelativeLuminance(hex: string): number {
  const rgb = parseHexColor(hex);
  if (!rgb) return 0;
  const parts = [rgb.r, rgb.g, rgb.b].map((v) => {
    const val = v / 255;
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
  });
  return parts[0] * 0.2126 + parts[1] * 0.7152 + parts[2] * 0.0722;
}

/**
 * Calculates WCAG 2.1 contrast ratio between two hex colors.
 */
export function getContrastRatio(color1: string, color2: string): number {
  const l1 = getRelativeLuminance(color1);
  const l2 = getRelativeLuminance(color2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Policy enforcing WCAG 2.1 contrast guidelines (Minimum 4.5:1 ratio for regular text).
 */
export class WCAGContrastPolicy implements Policy<DesignJSON> {
  public readonly name = "WCAG 2.1 Text Contrast Policy";

  public async evaluate(design: DesignJSON): Promise<PolicyResult> {
    for (const entity of Object.values(design.entities)) {
      if (entity.type === "TEXT") {
        const textFill = entity.components.style?.fillColorToken || "#000000";
        // Find parent container or page background
        let parentBg = "#ffffff";
        if (entity.parentId) {
          const parent = design.entities[entity.parentId];
          if (parent?.components.style?.fillColorToken) {
            parentBg = parent.components.style.fillColorToken;
          }
        }

        const ratio = getContrastRatio(textFill, parentBg);
        if (ratio < 4.5) {
          return {
            allowed: false,
            reason: `WCAG Contrast violation on text entity '${entity.id}': contrast ratio is ${ratio.toFixed(2)}:1, which is below the required 4.5:1 limit against background '${parentBg}'.`,
            severity: "WARNING",
          };
        }
      }
    }

    return { allowed: true };
  }
}

/**
 * Policy enforcing alt image properties for screen readers.
 */
export class AltTextImagePolicy implements Policy<DesignJSON> {
  public readonly name = "Alt Text Image accessibility Policy";

  public async evaluate(design: DesignJSON): Promise<PolicyResult> {
    for (const entity of Object.values(design.entities)) {
      if (entity.type === "IMAGE") {
        const label = entity.components.accessibility?.ariaLabel;
        const textContent = entity.components.content?.textContent;
        
        if (!label && !textContent) {
          return {
            allowed: false,
            reason: `Accessibility violation on image entity '${entity.id}': missing alternative text description ('ariaLabel' or 'textContent').`,
            severity: "WARNING",
          };
        }
      }
    }

    return { allowed: true };
  }
}

/**
 * Modular Policy Engine evaluating security rules, feature capabilities,
 * design system rules, and workspace compliance policies.
 */
export class PolicyEngine {
  private policies = new Map<string, Policy<any>[]>();

  /**
   * Register a policy under a specific category code (e.g. 'SECURITY', 'AI_COST', 'DESIGN_COMPLIANCE').
   */
  public registerPolicy(category: string, policy: Policy<any>): void {
    let list = this.policies.get(category);
    if (!list) {
      list = [];
      this.policies.set(category, list);
    }
    list.push(policy);
  }

  /**
   * Evaluates all registered policies in the given category against target data.
   */
  public async evaluatePolicies(category: string, targetData: any): Promise<PolicyResult> {
    const list = this.policies.get(category);
    if (!list || list.length === 0) {
      return { allowed: true };
    }

    for (const policy of list) {
      try {
        const result = await policy.evaluate(targetData);
        if (!result.allowed) {
          return {
            allowed: false,
            reason: `PolicyEngine: Policy '${policy.name}' in category '${category}' rejected action. Reason: ${result.reason || "N/A"}`,
            severity: result.severity,
          };
        }
      } catch (err: any) {
        return {
          allowed: false,
          reason: `PolicyEngine: Policy evaluation failed on '${policy.name}'. Error: ${err?.message || err}`,
          severity: "ERROR",
        };
      }
    }

    return { allowed: true };
  }
}
