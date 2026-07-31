import { useMutation } from "@tanstack/react-query";
import { SaveBriefInput, SaveBriefResponse } from "@/features/wizard/types";

/**
 * React Query mutation hook for saving a Design Brief.
 * Creates both the DesignBrief record and a blank project in one call.
 * Returns { briefId, projectId } for redirect to /editor/[projectId]?briefId=xxx
 */
export const useSaveBrief = () => {
  return useMutation<
    SaveBriefResponse,
    Error,
    SaveBriefInput
  >({
    mutationFn: async (input: SaveBriefInput) => {
      const response = await fetch("/api/wizard/briefs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({})) as any;
        // Hono zod-validator returns { success: false, error: { issues: [...] } }
        // Plain API errors return { error: "string" }
        const msg =
          typeof body?.error === "string"
            ? body.error
            : body?.error?.issues?.[0]?.message
            ? `Validation: ${body.error.issues[0].message} (field: ${body.error.issues[0].path?.join(".") ?? "unknown"})`
            : "Failed to save design brief";
        throw new Error(msg);
      }

      const { data } = await response.json() as { data: SaveBriefResponse };
      return data;
    },
  });
};
