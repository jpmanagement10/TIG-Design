export class JsonNormalizer {
  /**
   * Normalizes raw LLM output or design props into standardized Fabric/Semantic properties.
   */
  public static normalizeProps(rawProps: Record<string, any>): Record<string, any> {
    if (!rawProps || typeof rawProps !== "object") return {};

    const normalized: Record<string, any> = { ...rawProps };

    // 1. Color mapping fixes
    if (normalized.buttonColor && !normalized.fill) {
      normalized.fill = this.resolveColor(normalized.buttonColor);
    }

    if (normalized.textColor && !normalized.color) {
      normalized.color = this.resolveColor(normalized.textColor);
    }

    if (normalized.bg && !normalized.backgroundColor) {
      normalized.backgroundColor = this.resolveColor(normalized.bg);
    }

    // 2. Numeric dimension fixes
    if (typeof normalized.width === "string") {
      const parsed = parseInt(normalized.width, 10);
      if (!isNaN(parsed)) normalized.width = parsed;
    }

    if (typeof normalized.height === "string") {
      const parsed = parseInt(normalized.height, 10);
      if (!isNaN(parsed)) normalized.height = parsed;
    }

    // 3. Radius normalization
    if (typeof normalized.radius === "string") {
      const parsed = parseInt(normalized.radius, 10);
      normalized.radius = !isNaN(parsed) ? parsed : 12;
    }

    // 4. Children recursion
    if (Array.isArray(normalized.children)) {
      normalized.children = normalized.children.map((child) => this.normalizeProps(child));
    }

    return normalized;
  }

  private static resolveColor(colorName: string): string {
    const namedColors: Record<string, string> = {
      blue: "#2563eb",
      sky: "#38bdf8",
      dark: "#0f172a",
      slate: "#1e293b",
      white: "#ffffff",
      emerald: "#10b981",
      amber: "#f59e0b",
      purple: "#8b5cf6",
    };
    return namedColors[colorName.toLowerCase()] || colorName;
  }
}
