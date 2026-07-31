import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.orders[":id"]["claim"]["$post"], 200>;

export const useClaimOrder = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation<ResponseType, Error, { id: string }>({
    mutationFn: async ({ id }) => {
      const response = await client.api.orders[":id"].claim.$post({
        param: { id },
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error((err as any).error || "Something went wrong claiming order");
      }

      return await response.json();
    },
    onSuccess: (_, variables) => {
      toast.success("Order claimed! You are now assigned to this project.");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order", { id: variables.id }] });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to claim order");
    },
  });

  return mutation;
};
