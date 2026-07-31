import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.users[":id"]["$patch"], 200>;
type RequestType = InferRequestType<typeof client.api.users[":id"]["$patch"]>["json"];

export const useUpdateUser = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation<ResponseType, Error, { id: string; json: RequestType }>({
    mutationFn: async ({ id, json }) => {
      const response = await client.api.users[":id"].$patch({
        param: { id },
        json,
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error((err as any).error || "Failed to update user");
      }

      return await response.json();
    },
    onSuccess: () => {
      toast.success("User role / credits updated!");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update user");
    },
  });

  return mutation;
};
