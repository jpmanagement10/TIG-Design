import { Context, Hono } from "hono";
import { handle } from "hono/vercel";
import { AuthConfig, initAuthConfig } from "@hono/auth-js";

import ai from "./ai";
import users from "./users";
import images from "./images";
import projects from "./projects";
import subscriptions from "./subscriptions";
import categories from "./categories";
import orders from "./orders";
import workspaces from "./workspaces";
import wizards from "./wizards";
import planning from "./planning";
import documentTree from "./document-tree";
import designSystem from "./design-system";
import aiOrchestration from "./ai-orchestration";
import coDesign from "./co-design";
import exportRoute from "./export";
import adminSettings from "./admin-settings";
import v1 from "./v1";
import plugins from "./plugins";
import intelligence from "./intelligence";
import telemetry from "./telemetry";
import gateway from "./gateway";
import wizardBriefs from "./wizard-briefs";
import editorGenerate from "./editor-generate";

import health from "./health";

import authConfig from "@/auth.config";

import { cors } from "hono/cors";

import { handleApiError } from "@/lib/api/error-wrapper";

// Revert to "edge" if planning on running on the edge
export const runtime = "nodejs";

function getAuthConfig(c: Context): AuthConfig {
  return {
    ...authConfig,
    secret: c.env?.AUTH_SECRET ?? authConfig.secret ?? process.env.AUTH_SECRET,
  } as unknown as AuthConfig;
};

const app = new Hono().basePath("/api");

app.use("*", cors({
  origin: (origin) => origin,
  credentials: true,
}));

app.onError((err, c) => {
  return handleApiError(c, err);
});

app.use("*", initAuthConfig(getAuthConfig));

const routes = app
  .route("/ai", ai)
  .route("/users", users)
  .route("/images", images)
  .route("/projects", projects)
  .route("/subscriptions", subscriptions)
  .route("/categories", categories)
  .route("/orders", orders)
  .route("/workspaces", workspaces)
  .route("/wizards", wizards)
  .route("/planning", planning)
  .route("/document-tree", documentTree)
  .route("/design-system", designSystem)
  .route("/ai-orchestration", aiOrchestration)
  .route("/co-design", coDesign)
  .route("/export", exportRoute)
  .route("/admin-settings", adminSettings)
  .route("/system", health)
  .route("/plugins", plugins)
  .route("/intelligence", intelligence)
  .route("/telemetry", telemetry)
  .route("/gateway", gateway)
  .route("/wizard", wizardBriefs)
  .route("/editor", editorGenerate)
  .route("/v1", v1);

export const GET = handle(app);
export const POST = handle(app);
export const PATCH = handle(app);
export const DELETE = handle(app);

export type AppType = typeof routes;
