import { useQuery } from "@tanstack/react-query";
import { InferResponseType } from "hono";

import { client } from "@/lib/hono";

export type ProjectCommentsResponseType = InferResponseType<typeof client.api.orders.comments.project[":projectId"]["$get"], 200>;

export const useGetProjectComments = (projectId: string) => {
  const query = useQuery({
    queryKey: ["project-comments", { projectId }],
    queryFn: async () => {
      const response = await client.api.orders.comments.project[":projectId"].$get({
        param: { projectId },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch project comments");
      }

      const { data } = await response.json();
      return data;
    },
    enabled: !!projectId,
  });

  return query;
};
