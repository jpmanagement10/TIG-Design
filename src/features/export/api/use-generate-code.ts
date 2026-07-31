import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";
import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.export["code-gen"]["$post"], 200>;
type RequestType = InferRequestType<typeof client.api.export["code-gen"]["$post"]>["json"];

export const useGenerateCode = () => {
  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api.export["code-gen"].$post({ json });

      if (!response.ok) {
        let errText = "AI Code Generation failed";
        try {
          const errBody = await response.json();
          if ((errBody as any)?.error) errText = (errBody as any).error;
        } catch {}
        throw new Error(errText);
      }

      return await response.json();
    },
    onSuccess: () => {
      toast.success("WCAG 2.2 AA production code synthesized!");
    },
    onError: (error) => {
      toast.error(error.message || "Code generation failed");
    },
  });

  return mutation;
};
