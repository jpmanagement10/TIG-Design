import { z } from "zod";
import bcrypt from "bcryptjs";
import type { NextAuthConfig } from "next-auth";
import { eq } from "drizzle-orm";
import { JWT } from "next-auth/jwt";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";

import { db } from "@/db/drizzle";
import { users } from "@/db/schema";

const CredentialsSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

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

export default {
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  trustHost: true,
  adapter: DrizzleAdapter(db),
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const validatedFields = CredentialsSchema.safeParse(credentials);

        if (!validatedFields.success) {
          return null;
        }

        const { email, password } = validatedFields.data;

        const query = await db
          .select()
          .from(users)
          .where(eq(users.email, email));

        const user = query[0];

        if (!user || !user.password) {
          return null;
        }

        const passwordsMatch = await bcrypt.compare(
          password,
          user.password,
        );

        if (!passwordsMatch) {
          return null;
        }

        return user;
      },
    }), 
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
    error: "/sign-in"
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
      } else if (token.id) {
        try {
          const [dbUser] = await db
            .select({
              role: users.role,
              creditBalance: users.creditBalance,
            })
            .from(users)
            .where(eq(users.id, token.id));

          if (dbUser) {
            token.role = dbUser.role;
            token.creditBalance = dbUser.creditBalance;
          }
        } catch (error) {
          console.error("Error refreshing JWT user data:", error);
        }
      }

      return token;
    }
  },
} satisfies NextAuthConfig
