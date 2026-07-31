import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.orders.comments.project[":projectId"]["$post"], 200>;
type RequestType = InferRequestType<typeof client.api.orders.comments.project[":projectId"]["$post"]>["json"];

export const useCreateProjectComment = (projectId: string) => {
  const queryClient = useQueryClient();

  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api.orders.comments.project[":projectId"].$post({
        param: { projectId },
        json,
      });

      if (!response.ok) {
        throw new Error("Failed to post comment/annotation");
      }

      return await response.json();
    },
    onSuccess: () => {
      toast.success("Comment added to project canvas!");
      queryClient.invalidateQueries({ queryKey: ["project-comments", { projectId }] });
      queryClient.invalidateQueries({ queryKey: ["project-order", { projectId }] });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to post comment");
    },
  });

  return mutation;
};
