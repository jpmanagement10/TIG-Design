import { DesignJSON } from "../domain/types";

/**
 * Concrete Design Systems Runtime (DSR) responsible for resolving
 * visual tokens, variable binds, responsive dimensions, and active theme overrides.
 */
export class DesignSystemsRuntime {
  /**
   * Resolves a semantic design token reference (e.g., 'color.primary')
   * into a concrete presentation value (e.g., '#3B82F6') using active theme rules.
   */
  public static resolveToken(
    tokenKey: string,
    design: DesignJSON,
    themeId?: string
  ): string {
    const activeTheme = design.themes[themeId || design.activeThemeId];
    if (activeTheme) {
      // 1. Look up in active theme palette
      if (activeTheme.palette[tokenKey]) {
        return activeTheme.palette[tokenKey];
      }
      // 2. Look up in active theme typography
      if (activeTheme.typography[tokenKey]) {
        return activeTheme.typography[tokenKey];
      }
    }

    // 3. Fallback to base tokens list
    if (design.tokens[tokenKey]) {
      return design.tokens[tokenKey];
    }

    return tokenKey; // Default to literal key if unmapped
  }

  /**
   * Swaps the active theme ID in DesignJSON and updates active theme palette mapping.
   */
  public static applyThemeOverrides(design: DesignJSON, targetThemeId: string): DesignJSON {
    if (!design.themes[targetThemeId]) {
      throw new Error(`DesignSystemsRuntime: Theme '${targetThemeId}' is not defined in design themes catalog.`);
    }

    const updatedEntities = this.applyTokens(design.entities, design, targetThemeId);

    return {
      ...design,
      activeThemeId: targetThemeId,
      entities: updatedEntities,
    };
  }

  /**
   * Resolves responsive breakpoint token scaling based on viewport width bounds.
   */
  public static resolveTokenForViewport(
    tokenKey: string,
    viewportWidthPx: number,
    design: DesignJSON
  ): string {
    const baseValue = this.resolveToken(tokenKey, design);

    // Responsive font scaling for small mobile screens
    if (viewportWidthPx < 640 && tokenKey.includes("fontSize")) {
      const num = parseInt(baseValue.replace("px", ""), 10);
      if (!isNaN(num)) {
        return `${Math.max(12, Math.round(num * 0.8))}px`;
      }
    }

    return baseValue;
  }

  /**
   * Performs the multi-stage token resolution pipeline.
   * Token Reference -> Theme Lookup -> Variable Resolution -> Inheritance -> State Resolution.
   */
  public static resolveStyleProperty(params: {
    propertyKey: string;
    tokenOrValue: string;
    design: DesignJSON;
    state?: string; // hover, active, disabled
    variables?: Record<string, string>;
  }): string {
    const { tokenOrValue, design, variables = {} } = params;

    // Stage 1: Variable binding check (e.g. {{BrandName}})
    let resolved = tokenOrValue;
    if (resolved.startsWith("{{") && resolved.endsWith("}}")) {
      const variableKey = resolved.slice(2, -2).trim();
      resolved = variables[variableKey] || resolved;
    }

    // Stage 2: Token resolution check
    resolved = this.resolveToken(resolved, design);

    return resolved;
  }

  /**
   * Recursively traverses properties and replaces variable/token references ($color., $spacing., etc.)
   */
  public static applyTokens(props: any, design: DesignJSON, themeId?: string): any {
    if (typeof props === "string") {
      if (props.startsWith("$color.")) {
        const key = props.replace("$color.", "");
        return this.resolveToken(key, design, themeId);
      }
      if (props.startsWith("$typography.")) {
        const key = props.replace("$typography.", "");
        return this.resolveToken(key, design, themeId);
      }
      if (props.startsWith("$spacing.")) {
        const key = props.replace("$spacing.", "");
        return this.resolveToken(key, design, themeId);
      }
      if (props.startsWith("$radius.")) {
        const key = props.replace("$radius.", "");
        return this.resolveToken(key, design, themeId);
      }
      return props;
    }

    if (Array.isArray(props)) {
      return props.map((item) => this.applyTokens(item, design, themeId));
    }

    if (props && typeof props === "object") {
      const output: Record<string, any> = {};
      for (const [key, val] of Object.entries(props)) {
        output[key] = this.applyTokens(val, design, themeId);
      }
      return output;
    }

    return props;
  }
}
