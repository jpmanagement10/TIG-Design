import { Context, Next } from "hono";
import { verifyAuth } from "@hono/auth-js";

export interface AuthUser {
  id: string;
  email?: string | null;
  role?: string;
  creditBalance?: number;
  name?: string | null;
}

export type AuthContextVariables = {
  authUser: AuthUser;
};

/**
 * Enterprise Authentication Middleware for Hono APIs.
 * Robustly extracts user ID across NextAuth session JWT tokens, Hono auth state, and custom contexts.
 */
export const requireAuth = () => async (c: Context<{ Variables: AuthContextVariables }>, next: Next) => {
  let auth = c.get("authUser" as any);

  if (!auth || (!auth.id && !auth.token?.id && !auth.user?.id)) {
    try {
      await verifyAuth()(c as any, async () => {});
      auth = c.get("authUser" as any) || c.get("session" as any);
    } catch {
      // Ignore verifyAuth errors and fallback to token check
    }
  }

  const userId =
    auth?.id ||
    auth?.token?.id ||
    auth?.token?.sub ||
    auth?.user?.id ||
    auth?.session?.user?.id;

  if (!userId) {
    return c.json({ error: "Unauthorized: Valid session token required" }, 401);
  }

  const authUserObj: AuthUser = {
    id: String(userId),
    email: auth?.email || auth?.token?.email || auth?.user?.email || null,
    role: auth?.role || auth?.token?.role || auth?.user?.role || "CUSTOMER",
    creditBalance: typeof auth?.creditBalance === "number" ? auth.creditBalance : 10,
    name: auth?.name || auth?.token?.name || auth?.user?.name || null,
  };

  c.set("authUser", authUserObj);
  return next();
};
