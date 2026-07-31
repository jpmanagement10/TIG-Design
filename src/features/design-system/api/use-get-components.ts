import { InferResponseType } from "hono";
import { useQuery } from "@tanstack/react-query";
import { client } from "@/lib/hono";

export type ResponseType = InferResponseType<typeof client.api["design-system"]["components"]["$get"], 200>;

export const useGetComponents = (category?: string) => {
  const query = useQuery({
    queryKey: ["component-definitions", { category }],
    queryFn: async () => {
      const response = await client.api["design-system"]["components"].$get({
        query: {
          category: category || "",
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch component definitions");
      }

      const { data } = await response.json();
      return data;
    },
  });

  return query;
};
