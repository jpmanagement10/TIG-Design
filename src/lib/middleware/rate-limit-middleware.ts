import { Context, Next } from "hono";

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const rateLimitCache = new Map<string, RateLimitEntry>();

// Periodic cleanup every 5 minutes to prevent memory leak
setInterval(() => {
  const now = Date.now();
  rateLimitCache.forEach((entry, key) => {
    if (now > entry.resetTime) {
      rateLimitCache.delete(key);
    }
  });
}, 5 * 60 * 1000);

export interface RateLimitOptions {
  windowMs?: number; // default 60 seconds
  maxRequests?: number; // default 100 requests per window
  keyGenerator?: (c: Context) => string;
}

/**
 * Structured Rate Limiting Middleware for Hono API Gateway.
 * Enforces per-workspace or per-IP rate limits with standard HTTP headers.
 */
export const rateLimit = (options: RateLimitOptions = {}) => {
  const windowMs = options.windowMs || 60 * 1000;
  const maxRequests = options.maxRequests || 100;
  const keyGenerator =
    options.keyGenerator ||
    ((c: Context) => {
      const workspaceId = c.req.header("X-Workspace-ID") || c.req.query("workspaceId");
      if (workspaceId) return `ws_${workspaceId}`;
      const authUser = c.get("authUser" as any) as any;
      if (authUser?.id) return `user_${authUser.id}`;
      const ip = c.req.header("x-forwarded-for") || c.req.header("cf-connecting-ip") || "unknown_ip";
      return `ip_${ip}`;
    });

  return async (c: Context, next: Next) => {
    const key = keyGenerator(c);
    const now = Date.now();

    let entry = rateLimitCache.get(key);
    if (!entry || now > entry.resetTime) {
      entry = {
        count: 0,
        resetTime: now + windowMs,
      };
      rateLimitCache.set(key, entry);
    }

    entry.count += 1;
    const remaining = Math.max(0, maxRequests - entry.count);
    const resetSec = Math.ceil(entry.resetTime / 1000);

    c.header("X-RateLimit-Limit", maxRequests.toString());
    c.header("X-RateLimit-Remaining", remaining.toString());
    c.header("X-RateLimit-Reset", resetSec.toString());

    if (entry.count > maxRequests) {
      return c.json(
        {
          error: "Too Many Requests: Rate limit exceeded for this window",
          retryAfterSeconds: Math.ceil((entry.resetTime - now) / 1000),
        },
        429
      );
    }

    return next();
  };
};
