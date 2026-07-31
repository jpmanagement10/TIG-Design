import { InferResponseType } from "hono";
import { useQuery } from "@tanstack/react-query";
import { client } from "@/lib/hono";

export type ResponseType = InferResponseType<typeof client.api["document-tree"]["pages"][":pageId"]["tree"]["$get"], 200>;

export const useGetPageTree = (pageId: string) => {
  const query = useQuery({
    enabled: !!pageId,
    queryKey: ["page-tree", { pageId }],
    queryFn: async () => {
      const response = await client.api["document-tree"]["pages"][":pageId"]["tree"].$get({
        param: {
          pageId,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch page semantic tree");
      }

      const { data } = await response.json();
      return data;
    },
  });

  return query;
};
