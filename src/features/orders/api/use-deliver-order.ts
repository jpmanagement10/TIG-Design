import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.orders[":id"]["deliver"]["$post"], 200>;
type RequestType = InferRequestType<typeof client.api.orders[":id"]["deliver"]["$post"]>["json"];

export const useDeliverOrder = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation<ResponseType, Error, { id: string; json: RequestType }>({
    mutationFn: async ({ id, json }) => {
      const response = await client.api.orders[":id"].deliver.$post({
        param: { id },
        json,
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error((err as any).error || "Something went wrong delivering order");
      }

      return await response.json();
    },
    onSuccess: (_, variables) => {
      toast.success("Order marked as DELIVERED!");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order", { id: variables.id }] });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to deliver order");
    },
  });

  return mutation;
};
