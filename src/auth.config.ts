import type { NextAuthConfig } from "next-auth";
import type { JWT } from "next-auth/jwt";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";

declare module "next-auth/jwt" {
  interface JWT {
    id: string | undefined;
    role?: string;
    creditBalance?: number;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id: string | undefined;
    role?: string;
    creditBalance?: number;
  }
}

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      creditBalance: number;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

// Edge-safe config (no DB access) — this is what Edge Middleware uses.
// The full config in auth.ts extends this with the DrizzleAdapter and the
// Credentials provider, both of which require Node APIs unavailable at the edge.
export default {
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  trustHost: true,
  providers: [
    GitHub({
      clientId: process.env.AUTH_GITHUB_ID || "GITHUB_CLIENT_ID",
      clientSecret: process.env.AUTH_GITHUB_SECRET || "GITHUB_CLIENT_SECRET",
    }),
    Google({
      clientId: process.env.AUTH_GOOGLE_ID || "GOOGLE_CLIENT_ID",
      clientSecret: process.env.AUTH_GOOGLE_SECRET || "GOOGLE_CLIENT_SECRET",
    }),
  ],
  pages: {
    signIn: "/sign-in",
    error: "/sign-in",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async session({ session, token }) {
      if (token.id) {
        session.user.id = token.id;
        session.user.role = token.role || "CUSTOMER";
        session.user.creditBalance = typeof token.creditBalance === "number" ? token.creditBalance : 10;
      }

      return session;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role || "CUSTOMER";
        token.creditBalance = typeof (user as any).creditBalance === "number" ? (user as any).creditBalance : 10;
      }

      return token;
    },
  },
} satisfies NextAuthConfig;
