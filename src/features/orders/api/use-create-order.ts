import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.orders["$post"], 200>;
type RequestType = InferRequestType<typeof client.api.orders["$post"]>["json"];

export const useCreateOrder = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api.orders.$post({ json });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error((err as any).error || "Something went wrong creating order");
      }

      return await response.json();
    },
    onSuccess: () => {
      toast.success("Order submitted to professional designers!");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to submit order");
    },
  });

  return mutation;
};
