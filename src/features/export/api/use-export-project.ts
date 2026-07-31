import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";
import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.export.project["$post"], 200>;
type RequestType = InferRequestType<typeof client.api.export.project["$post"]>["json"];

export const useExportProject = () => {
  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api.export.project.$post({ json });

      if (!response.ok) {
        let errText = "Project export failed";
        try {
          const errBody = await response.json();
          if ((errBody as any)?.error) errText = (errBody as any).error;
        } catch {}
        throw new Error(errText);
      }

      return await response.json();
    },
    onSuccess: () => {
      toast.success("Export generated successfully!");
    },
    onError: (error) => {
      toast.error(error.message || "Export processing failed");
    },
  });

  return mutation;
};
