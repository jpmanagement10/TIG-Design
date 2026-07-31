import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";
import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api["ai-orchestration"]["synthesize"]["$post"], 201>;
type RequestType = InferRequestType<typeof client.api["ai-orchestration"]["synthesize"]["$post"]>["json"];

export const useSynthesize = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api["ai-orchestration"]["synthesize"].$post({ json });

      if (!response.ok) {
        let errText = "Multi-Agent synthesis failed";
        try {
          const errBody = await response.json();
          if ((errBody as any)?.error) errText = (errBody as any).error;
        } catch {}
        throw new Error(errText);
      }

      return await response.json();
    },
    onSuccess: () => {
      toast.success("AI Multi-Agent synthesis completed successfully");
      queryClient.invalidateQueries({ queryKey: ["page-tree"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to synthesize design");
    },
  });

  return mutation;
};
