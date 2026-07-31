import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";
import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api["co-design"]["apply-suggestion"]["$post"], 200>;
type RequestType = InferRequestType<typeof client.api["co-design"]["apply-suggestion"]["$post"]>["json"];

export const useApplySuggestion = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api["co-design"]["apply-suggestion"].$post({ json });

      if (!response.ok) {
        let errText = "Failed to apply AI suggestion";
        try {
          const errBody = await response.json();
          if ((errBody as any)?.error) errText = (errBody as any).error;
        } catch {}
        throw new Error(errText);
      }

      return await response.json();
    },
    onSuccess: () => {
      toast.success("AI suggestion applied to canvas");
      queryClient.invalidateQueries({ queryKey: ["page-tree"] });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to apply suggestion");
    },
  });

  return mutation;
};
