import { z } from "zod";
import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import { eq } from "drizzle-orm";
import Credentials from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";

import authConfig from "@/auth.config";
import { db } from "@/db/drizzle";
import { users } from "@/db/schema";

const CredentialsSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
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
    ...authConfig.providers,
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt(params) {
      const { token, user } = params;

      if (user) {
        return authConfig.callbacks!.jwt!(params);
      }

      if (token.id) {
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
    },
  },
});
