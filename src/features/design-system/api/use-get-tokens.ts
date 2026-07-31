import { InferResponseType } from "hono";
import { useQuery } from "@tanstack/react-query";
import { client } from "@/lib/hono";

export type ResponseType = InferResponseType<typeof client.api["design-system"]["tokens"]["$get"], 200>;

export const useGetTokens = (workspaceId?: string) => {
  const query = useQuery({
    queryKey: ["design-tokens", { workspaceId }],
    queryFn: async () => {
      const response = await client.api["design-system"]["tokens"].$get({
        query: {
          workspaceId: workspaceId || "",
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch design tokens");
      }

      const { data } = await response.json();
      return data;
    },
  });

  return query;
};
