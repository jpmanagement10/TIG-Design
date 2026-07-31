import { Hono } from "hono";
import workspaces from "./workspaces";
import ai from "./ai";
import wizards from "./wizards";
import planning from "./planning";
import documentTree from "./document-tree";
import designSystem from "./design-system";
import aiOrchestration from "./ai-orchestration";
import coDesign from "./co-design";
import orders from "./orders";
import exportRoute from "./export";
import { rateLimit } from "@/lib/middleware/rate-limit-middleware";

const app = new Hono()
  // Global API Gateway Rate Limiter (Standard Enterprise tier: 300 req / minute)
  .use("*", rateLimit({ windowMs: 60 * 1000, maxRequests: 300 }))
  .get("/health", (c) => {
    return c.json({
      status: "healthy",
      version: "v1.0.0",
      timestamp: new Date().toISOString(),
      gateway: "Tig Design OS API Gateway",
    });
  })
  .route("/workspaces", workspaces)
  .route("/ai", ai)
  .route("/wizards", wizards)
  .route("/wizard", wizards)
  .route("/planning", planning)
  .route("/document-tree", documentTree)
  .route("/design-system", designSystem)
  .route("/ai-orchestration", aiOrchestration)
  .route("/co-design", coDesign)
  .route("/orders", orders)
  .route("/export", exportRoute);

export default app;
