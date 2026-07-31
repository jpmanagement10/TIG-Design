import { Hono } from "hono";
import { requireAuth } from "@/lib/middleware/auth-middleware";
import { getServerKernel } from "@/core/runtime/server";

const app = new Hono()
  /**
   * GET /api/telemetry
   * Returns recent telemetry logs and metric records from kernel telemetry buffer.
   */
  .get("/", requireAuth(), async (c) => {
    try {
      const kernel = await getServerKernel();
      const telemetry = kernel.container.resolve<any>("Telemetry");
      const logs = telemetry && typeof telemetry.getRecentLogs === "function" ? telemetry.getRecentLogs(50) : [];
      const metrics = telemetry && typeof telemetry.getMetrics === "function" ? telemetry.getMetrics() : [];

      return c.json({
        data: {
          logs,
          metrics,
        },
      });
    } catch (err: any) {
      return c.json({ error: err?.message || "Failed to fetch telemetry metrics" }, 500);
    }
  });

export default app;
