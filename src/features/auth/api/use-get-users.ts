import { useQuery } from "@tanstack/react-query";
import { InferResponseType } from "hono";

import { client } from "@/lib/hono";

export type UsersResponseType = InferResponseType<typeof client.api.users["$get"], 200>;

export const useGetUsers = () => {
  const query = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const response = await client.api.users.$get();

      if (!response.ok) {
        throw new Error("Failed to fetch users");
      }

      const { data } = await response.json();
      return data;
    },
  });

  return query;
};
