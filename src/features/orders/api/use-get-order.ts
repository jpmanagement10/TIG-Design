import { useQuery } from "@tanstack/react-query";
import { InferResponseType } from "hono";

import { client } from "@/lib/hono";

export type OrderResponseType = InferResponseType<typeof client.api.orders[":id"]["$get"], 200>;

export const useGetOrder = (id?: string) => {
  const query = useQuery({
    enabled: !!id,
    queryKey: ["order", { id }],
    queryFn: async () => {
      const response = await client.api.orders[":id"].$get({
        param: { id: id as string },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch order details");
      }

      const { data } = await response.json();
      return data;
    },
  });

  return query;
};
