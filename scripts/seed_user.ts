import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "postgresql://neondb_owner:npg_ofF8A2tHZEOB@ep-little-term-atarb8ob-pooler.c-9.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
}

import { db } from "../src/db/drizzle";
import { users, projects, orders } from "../src/db/schema";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

async function main() {
  console.log("Seeding and fixing user IDs...");
  const email = "admin@tigdesign.com";
  const password = "password123";
  const hashedPassword = await bcrypt.hash(password, 10);

  const [dbUser] = await db.select().from(users).where(eq(users.email, email));
  let userId = "admin-user-001";
  if (!dbUser) {
    await db.insert(users).values({
      id: userId,
      name: "Admin User",
      email: email,
      password: hashedPassword,
      role: "ADMIN",
      creditBalance: 500,
    });
    console.log("Created admin user");
  } else {
    userId = dbUser.id;
    await db.update(users).set({
      password: hashedPassword,
      role: "ADMIN",
      creditBalance: 500,
    }).where(eq(users.email, email));
    console.log("Updated admin user ID:", userId);
  }

  // Ensure projects belong to this user
  const userProjects = await db.select().from(projects).where(eq(projects.userId, userId));
  if (userProjects.length === 0) {
    const [newProj] = await db.insert(projects).values({
      name: "SaaS Marketing Banner Launch",
      userId: userId,
      json: JSON.stringify({
        version: "5.3.0",
        objects: [
          {
            type: "rect",
            version: "5.3.0",
            originX: "left",
            originY: "top",
            left: 100,
            top: 100,
            width: 400,
            height: 250,
            fill: "#3b82f6",
            rx: 12,
            ry: 12
          },
          {
            type: "textbox",
            version: "5.3.0",
            originX: "left",
            originY: "top",
            left: 140,
            top: 180,
            width: 320,
            fontSize: 28,
            fontWeight: "bold",
            fontFamily: "Inter",
            fill: "#ffffff",
            text: "Build Faster with AI"
          }
        ]
      }),
      width: 1200,
      height: 900,
    }).returning();
    console.log("Created sample project ID:", newProj.id);
  } else {
    console.log(`User owns ${userProjects.length} projects`);
  }

  // Re-assign all existing projects in DB to this user so editor opens cleanly
  const allProjs = await db.select().from(projects).limit(5);
  for (const p of allProjs) {
    await db.update(projects).set({ userId }).where(eq(projects.id, p.id));
  }
  console.log("Re-assigned existing projects to admin user!");

  process.exit(0);
}

main().catch((err) => {
  console.error("Seeding error:", err);
  process.exit(1);
});
