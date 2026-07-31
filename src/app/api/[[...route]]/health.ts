import { Hono } from "hono";
import { db } from "@/db/drizzle";
import { users } from "@/db/schema";
import { sql } from "drizzle-orm";

const app = new Hono();

/**
 * GET /api/system/health
 * Returns live status of AI providers, database connectivity, and runtime metrics.
 */
app.get("/health", async (c) => {
  const healthData: Record<string, any> = {
    status: "healthy",
    timestamp: new Date().toISOString(),
    database: { status: "unhealthy", latencyMs: 0 },
    providers: {
      openai: { status: "unavailable" },
      anthropic: { status: "unavailable" },
      gemini: { status: "unavailable" },
      replicate: { status: "unavailable" },
    },
    system: {
      memoryUsage: {},
      uptimeSeconds: process.uptime(),
    }
  };

  // 1. Audit Database connectivity
  const dbStart = Date.now();
  try {
    await db.execute(sql`SELECT 1`);
    healthData.database.status = "healthy";
    healthData.database.latencyMs = Date.now() - dbStart;
  } catch (dbErr: any) {
    console.error("Health check DB query failure:", dbErr);
    healthData.status = "unhealthy";
    healthData.database.error = dbErr.message;
  }

  // 2. Audit AI provider setup
  if (process.env.OPENAI_API_KEY) {
    healthData.providers.openai.status = "available";
  }
  if (process.env.ANTHROPIC_API_KEY) {
    healthData.providers.anthropic.status = "available";
  }
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) {
    healthData.providers.gemini.status = "available";
  }
  if (process.env.REPLICATE_API_TOKEN) {
    healthData.providers.replicate.status = "available";
  }

  // 3. Runtime statistics
  const memory = process.memoryUsage();
  healthData.system.memoryUsage = {
    rssMb: Math.round(memory.rss / 1024 / 1024),
    heapTotalMb: Math.round(memory.heapTotal / 1024 / 1024),
    heapUsedMb: Math.round(memory.heapUsed / 1024 / 1024),
    externalMb: Math.round(memory.external / 1024 / 1024),
  };

  return c.json({
    success: true,
    data: healthData
  }, healthData.status === "healthy" ? 200 : 500);
});

export default app;
