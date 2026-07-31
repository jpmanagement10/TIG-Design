import { useQuery } from "@tanstack/react-query";
import { InferResponseType } from "hono";

import { client } from "@/lib/hono";

export type ProjectOrderResponseType = InferResponseType<typeof client.api.orders.project[":projectId"]["$get"], 200>;

export const useGetProjectOrder = (projectId: string) => {
  const query = useQuery({
    queryKey: ["project-order", { projectId }],
    queryFn: async () => {
      const response = await client.api.orders.project[":projectId"].$get({
        param: { projectId },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch project order");
      }

      const { data } = await response.json();
      return data;
    },
    enabled: !!projectId,
  });

  return query;
};
