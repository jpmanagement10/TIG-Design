import { useQuery } from "@tanstack/react-query";

import { client } from "@/lib/hono";

export const useGetGeneration = (id: string) => {
  const query = useQuery({
    enabled: !!id,
    queryKey: ["ai-generation", id],
    refetchInterval: (query) => {
      const data = query.state.data as any;
      if (data?.versions && Array.isArray(data.versions) && data.versions.length > 0) {
        return false;
      }
      return 1500;
    },
    queryFn: async () => {
      const response = await client.api.ai.generations[":id"].$get({
        param: { id },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch generation details");
      }

      const text = await response.text();
      let resJson: any = {};
      try {
        resJson = text ? JSON.parse(text) : {};
      } catch (e) {
        console.error("Failed to parse generation response JSON:", e);
      }
      return resJson.data;
    },
  });

  return query;
};
