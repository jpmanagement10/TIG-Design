import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";
import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api["co-design"]["chat"]["$post"], 200>;
type RequestType = InferRequestType<typeof client.api["co-design"]["chat"]["$post"]>["json"];

export const useCoDesignChat = () => {
  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api["co-design"]["chat"].$post({ json });

      if (!response.ok) {
        let errText = "Co-design chat request failed";
        try {
          const errBody = await response.json();
          if ((errBody as any)?.error) errText = (errBody as any).error;
        } catch {}
        throw new Error(errText);
      }

      return await response.json();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to communicate with AI Partner");
    },
  });

  return mutation;
};
