import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";
import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api["ai-orchestration"]["subagent"]["$post"], 200>;
type RequestType = InferRequestType<typeof client.api["ai-orchestration"]["subagent"]["$post"]>["json"];

export const useSubAgent = () => {
  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api["ai-orchestration"]["subagent"].$post({ json });

      if (!response.ok) {
        let errText = "Sub-agent execution failed";
        try {
          const errBody = await response.json();
          if ((errBody as any)?.error) errText = (errBody as any).error;
        } catch {}
        throw new Error(errText);
      }

      return await response.json();
    },
    onSuccess: () => {
      toast.success("Sub-agent step completed");
    },
    onError: (error) => {
      toast.error(error.message || "Sub-agent failed");
    },
  });

  return mutation;
};
