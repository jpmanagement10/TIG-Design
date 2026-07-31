import { eq, and } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { designTokens } from "@/db/schema";

export interface ResolvedDesignTokens {
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
    [key: string]: string;
  };
  typography: {
    heading: string;
    body: string;
    code: string;
    [key: string]: string;
  };
  spacing: {
    xs: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
    [key: string]: string;
  };
  radius: {
    sm: string;
    md: string;
    lg: string;
    full: string;
    [key: string]: string;
  };
  shadows: {
    sm: string;
    md: string;
    lg: string;
    [key: string]: string;
  };
  raw: Array<{
    id: string;
    workspaceId: string | null;
    tokenGroup: string;
    tokenKey: string;
    tokenValue: string;
    description: string | null;
  }>;
}

const DEFAULT_TOKENS: Omit<ResolvedDesignTokens, "raw"> = {
  colors: {
    primary: "#2563eb",
    secondary: "#1e293b",
    accent: "#38bdf8",
    background: "#ffffff",
    text: "#0f172a",
    muted: "#64748b",
    border: "#e2e8f0",
  },
  typography: {
    heading: "Outfit",
    body: "Inter",
    code: "JetBrains Mono",
  },
  spacing: {
    xs: "4px",
    sm: "8px",
    md: "16px",
    lg: "24px",
    xl: "32px",
    "2xl": "48px",
  },
  radius: {
    sm: "4px",
    md: "8px",
    lg: "12px",
    full: "9999px",
  },
  shadows: {
    sm: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
    md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
    lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
  },
};

export class TokenEngine {
  /**
   * Resolves and categorizes all active design tokens for a given workspace.
   * Merges workspace overrides on top of standard enterprise defaults.
   */
  static async resolveWorkspaceTokens(workspaceId?: string | null): Promise<ResolvedDesignTokens> {
    const rawTokens = workspaceId
      ? await db
          .select()
          .from(designTokens)
          .where(eq(designTokens.workspaceId, workspaceId))
      : [];

    const resolved: ResolvedDesignTokens = {
      colors: { ...DEFAULT_TOKENS.colors },
      typography: { ...DEFAULT_TOKENS.typography },
      spacing: { ...DEFAULT_TOKENS.spacing },
      radius: { ...DEFAULT_TOKENS.radius },
      shadows: { ...DEFAULT_TOKENS.shadows },
      raw: rawTokens,
    };

    for (const token of rawTokens) {
      const group = token.tokenGroup.toUpperCase();
      const key = token.tokenKey.toLowerCase();
      const val = token.tokenValue;

      if (group === "COLOR" || group === "COLORS") {
        resolved.colors[key] = val;
      } else if (group === "TYPOGRAPHY" || group === "FONT" || group === "FONTS") {
        resolved.typography[key] = val;
      } else if (group === "SPACING") {
        resolved.spacing[key] = val;
      } else if (group === "RADIUS" || group === "BORDER_RADIUS") {
        resolved.radius[key] = val;
      } else if (group === "SHADOW" || group === "SHADOWS") {
        resolved.shadows[key] = val;
      }
    }

    return resolved;
  }

  /**
   * Recursively traverses a semantic properties object and replaces variable references
   * such as `$color.primary`, `$typography.heading`, or `$spacing.md` with resolved values.
   */
  static applyTokensToSemanticProps(props: any, tokens: ResolvedDesignTokens): any {
    if (typeof props === "string") {
      if (props.startsWith("$color.")) {
        const key = props.replace("$color.", "");
        return tokens.colors[key] || props;
      }
      if (props.startsWith("$typography.")) {
        const key = props.replace("$typography.", "");
        return tokens.typography[key] || props;
      }
      if (props.startsWith("$spacing.")) {
        const key = props.replace("$spacing.", "");
        return tokens.spacing[key] || props;
      }
      if (props.startsWith("$radius.")) {
        const key = props.replace("$radius.", "");
        return tokens.radius[key] || props;
      }
      return props;
    }

    if (Array.isArray(props)) {
      return props.map((item) => this.applyTokensToSemanticProps(item, tokens));
    }

    if (props && typeof props === "object") {
      const output: Record<string, any> = {};
      for (const [key, val] of Object.entries(props)) {
        output[key] = this.applyTokensToSemanticProps(val, tokens);
      }
      return output;
    }

    return props;
  }

  /**
   * Creates or updates a design token in the database for the given workspace.
   */
  static async upsertToken(params: {
    workspaceId: string;
    tokenGroup: string;
    tokenKey: string;
    tokenValue: string;
    description?: string;
  }) {
    const { workspaceId, tokenGroup, tokenKey, tokenValue, description } = params;

    // Check if token already exists
    const existing = await db
      .select()
      .from(designTokens)
      .where(
        and(
          eq(designTokens.workspaceId, workspaceId),
          eq(designTokens.tokenGroup, tokenGroup),
          eq(designTokens.tokenKey, tokenKey)
        )
      );

    if (existing.length > 0) {
      const [updated] = await db
        .update(designTokens)
        .set({
          tokenValue,
          description: description ?? existing[0].description,
        })
        .where(eq(designTokens.id, existing[0].id))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(designTokens)
        .values({
          workspaceId,
          tokenGroup: tokenGroup.toUpperCase(),
          tokenKey: tokenKey.toLowerCase(),
          tokenValue,
          description: description || null,
        })
        .returning();
      return created;
    }
  }

  /**
   * Deletes a specific design token by ID or key.
   */
  static async deleteToken(workspaceId: string, tokenId: string) {
    const [deleted] = await db
      .delete(designTokens)
      .where(and(eq(designTokens.id, tokenId), eq(designTokens.workspaceId, workspaceId)))
      .returning();
    return deleted;
  }
}
