import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.orders[":id"]["revisions"][":revisionId"]["resolve"]["$patch"], 200>;

export const useResolveRevision = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation<ResponseType, Error, { orderId: string; revisionId: string }>({
    mutationFn: async ({ orderId, revisionId }) => {
      const response = await client.api.orders[":id"].revisions[":revisionId"].resolve.$patch({
        param: { id: orderId, revisionId },
      });

      if (!response.ok) {
        throw new Error("Failed to resolve revision");
      }

      return await response.json();
    },
    onSuccess: (_, variables) => {
      toast.success("Revision marked as resolved!");
      queryClient.invalidateQueries({ queryKey: ["order", { id: variables.orderId }] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["project-order"] });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to resolve revision");
    },
  });

  return mutation;
};
