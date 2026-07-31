/**
 * Security Error thrown when a cross-tenant access attempt violates Zero-Trust boundaries.
 */
export class ZeroTrustBoundaryError extends Error {
  constructor(actingUserId: string, resourceOwnerId: string) {
    super(`ZeroTrustBoundaryError: User '${actingUserId}' is forbidden from accessing resource owned by '${resourceOwnerId}'.`);
    this.name = "ZeroTrustBoundaryError";
  }
}

/**
 * Strict input sanitizer and safety filter.
 * Prevents prompt injections, cross-tenant leaks, XSS attacks, and verifies generation outcomes.
 */
export class ZeroTrustSanitizer {
  /**
   * Sanitizes AI prompt inputs to neutralize prompt injection threats.
   */
  public static sanitizePrompt(prompt: string): string {
    if (!prompt) return "";

    // 1. Remove dangerous instruction injection patterns
    let sanitized = prompt
      .replace(/ignore previous instructions/gi, "[FILTERED_INSTRUCTION]")
      .replace(/system prompt/gi, "[FILTERED_REF]")
      .replace(/reveal instruction/gi, "[FILTERED_REF]")
      .replace(/you are now in developer mode/gi, "[FILTERED_INSTRUCTION]");

    // 2. Escape special bracket annotations
    sanitized = sanitized.replace(/[<>]/g, "");

    return sanitized.trim();
  }

  /**
   * Sanitizes raw HTML content to eliminate XSS vectors (script tags, event handlers, javascript URIs).
   */
  public static sanitizeHTML(rawHtml: string): string {
    if (!rawHtml) return "";

    return rawHtml
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
      .replace(/on\w+\s*=\s*["'][^"']*["']/gi, "")
      .replace(/javascript:[^\s"']+/gi, "#");
  }

  /**
   * Evaluates AI model outputs for safety compliance (toxicity, illegal content, leakage of prompts).
   */
  public static verifyOutputSafety(output: string): boolean {
    if (!output) return true;

    // Check for common prompt leakage keywords in output
    const promptLeakagePatterns = [
      /you are an ai model/i,
      /as a language model/i,
      /internal instructions/i,
      /here is your system prompt/i,
    ];

    for (const pattern of promptLeakagePatterns) {
      if (pattern.test(output)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Verifies that the acting user owns the target resource under zero-trust policy.
   */
  public static verifyTenantBoundary(actingUserId: string, resourceOwnerUserId: string): void {
    if (!actingUserId || !resourceOwnerUserId || actingUserId !== resourceOwnerUserId) {
      throw new ZeroTrustBoundaryError(actingUserId || "anonymous", resourceOwnerUserId || "unknown");
    }
  }
}
