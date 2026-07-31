import { useQuery } from "@tanstack/react-query";

import { client } from "@/lib/hono";
import { CategoryDomain } from "@/db/schema";

export const useGetCategories = (domain?: CategoryDomain) => {
  const query = useQuery({
    queryKey: ["categories", { domain }],
    queryFn: async () => {
      const response = await client.api.categories.$get({
        query: domain ? { domain } : {},
      });

      if (!response.ok) {
        throw new Error("Failed to fetch categories");
      }

      const { data } = await response.json();
      return data;
    },
  });

  return query;
};
