import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { requireAuth } from "@/lib/middleware/auth-middleware";
import { getServerKernel } from "@/core/runtime/server";

const app = new Hono()
  /**
   * GET /api/plugins
   * Returns list of all active registered plugins in the sandbox manager.
   */
  .get("/", requireAuth(), async (c) => {
    try {
      const kernel = await getServerKernel();
      const manager = kernel.container.resolve<any>("PluginSandboxManager");
      const plugins = manager ? manager.listActivePlugins() : [];
      return c.json({ data: plugins });
    } catch (err: any) {
      return c.json({ error: err?.message || "Failed to list active plugins" }, 500);
    }
  })
  /**
   * POST /api/plugins/verify
   * Evaluates if a given plugin ID holds a specific permission token.
   */
  .post(
    "/verify",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        pluginId: z.string(),
        permissionCode: z.string(),
      })
    ),
    async (c) => {
      const { pluginId, permissionCode } = c.req.valid("json");

      try {
        const kernel = await getServerKernel();
        const manager = kernel.container.resolve<any>("PluginSandboxManager");
        const hasPermission = manager ? manager.hasPermission(pluginId, permissionCode) : false;

        return c.json({
          data: {
            pluginId,
            permissionCode,
            allowed: hasPermission,
          },
        });
      } catch (err: any) {
        return c.json({ error: err?.message || "Permission verification failed" }, 500);
      }
    }
  );

export default app;
