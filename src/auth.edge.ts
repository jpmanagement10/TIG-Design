import NextAuth from "next-auth";

import authConfig from "@/auth.config";

// Edge-safe auth instance (no DB access) — for use in Edge Middleware only.
export const { auth } = NextAuth(authConfig);
