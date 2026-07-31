import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.orders[":id"]["comments"]["$post"], 200>;
type RequestType = InferRequestType<typeof client.api.orders[":id"]["comments"]["$post"]>["json"];

export const useCreateComment = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation<ResponseType, Error, { id: string; json: RequestType }>({
    mutationFn: async ({ id, json }) => {
      const response = await client.api.orders[":id"].comments.$post({
        param: { id },
        json,
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error((err as any).error || "Something went wrong adding comment");
      }

      return await response.json();
    },
    onSuccess: (_, variables) => {
      toast.success("Comment added");
      queryClient.invalidateQueries({ queryKey: ["order", { id: variables.id }] });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to add comment");
    },
  });

  return mutation;
};
