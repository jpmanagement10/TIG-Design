import { useQuery } from "@tanstack/react-query";

import { client } from "@/lib/hono";

export const useGetCategory = (idOrSlug: string) => {
  const query = useQuery({
    enabled: !!idOrSlug,
    queryKey: ["category", idOrSlug],
    queryFn: async () => {
      const response = await client.api.categories[":idOrSlug"].$get({
        param: { idOrSlug },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch category details");
      }

      const { data } = await response.json();
      return data;
    },
  });

  return query;
};
