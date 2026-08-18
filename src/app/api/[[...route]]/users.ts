import { z } from "zod";
import { Hono } from "hono";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { users } from "@/db/schema";

const app = new Hono()
  .post(
    "/",
    zValidator(
      "json",
      z.object({
        name: z.string(),
        email: z.string().email(),
        password: z.string().min(3).max(20),
      })
    ),
    async (c) => {
      const { name, email, password } = c.req.valid("json");

      const hashedPassword = await bcrypt.hash(password, 12);

      const query = await db
        .select()
        .from(users)
        .where(eq(users.email, email));

      if (query[0]) {
        return c.json({ error: "Email already in use" }, 400);
      }

      await db.insert(users).values({
        email,
        name,
        password: hashedPassword,
      });
      
      return c.json(null, 200);
    },
  )
  .get("/", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    if (!auth?.token?.id) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const [currentUser] = await db.select().from(users).where(eq(users.id, auth.token.id));
    if (currentUser?.role !== "ADMIN") {
      return c.json({ error: "Only admins can list users" }, 403);
    }

    const data = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        creditBalance: users.creditBalance,
      })
      .from(users);

    return c.json({ data }, 200);
  })
  .patch(
    "/:id",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string() })),
    zValidator(
      "json",
      z.object({
        role: z.enum(["CUSTOMER", "DESIGNER", "ADMIN"]).optional(),
        creditBalance: z.number().optional(),
      })
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth?.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const [currentUser] = await db.select().from(users).where(eq(users.id, auth.token.id));
      if (currentUser?.role !== "ADMIN") {
        return c.json({ error: "Only admins can update users" }, 403);
      }

      const { id } = c.req.valid("param");
      const { role, creditBalance } = c.req.valid("json");

      const updates: any = {};
      if (role !== undefined) updates.role = role;
      if (creditBalance !== undefined) updates.creditBalance = creditBalance;

      const [updatedUser] = await db
        .update(users)
        .set(updates)
        .where(eq(users.id, id))
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          creditBalance: users.creditBalance,
        });

      return c.json({ data: updatedUser }, 200);
    }
  );

export default app;
