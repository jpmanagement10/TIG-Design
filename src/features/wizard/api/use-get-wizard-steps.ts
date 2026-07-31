import { useQuery } from "@tanstack/react-query";
import { client } from "@/lib/hono";

export const useGetWizardSteps = (categoryId?: string) => {
  const query = useQuery({
    enabled: !!categoryId,
    queryKey: ["wizard-steps", categoryId],
    queryFn: async () => {
      const response = await client.api.wizards.categories[":categoryId"].$get({
        param: { categoryId: categoryId as string },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch wizard steps");
      }

      const { data } = await response.json();
      return data;
    },
  });

  return query;
};
