import { Context } from "hono";

export interface StandardErrorResponse {
  success: false;
  error: {
    message: string;
    code: string;
    traceId?: string;
    statusCode: number;
  };
}

/**
 * Shared API exception handler for returning standardized error response envelopes.
 */
export function handleApiError(c: Context, error: any, customMessage?: string) {
  console.error("API Exception Captured:", error);

  const traceId = c.req.header("x-trace-id") || crypto.randomUUID();
  const statusCode = error.status || error.statusCode || 500;
  const message = customMessage || error.message || "Internal server error occurred";
  const code = error.code || "INTERNAL_SERVER_ERROR";

  c.header("x-trace-id", traceId);

  return c.json({
    success: false,
    error: {
      message,
      code,
      traceId,
      statusCode,
    }
  }, statusCode);
}
