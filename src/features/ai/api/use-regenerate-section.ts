import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.ai["regenerate-section"]["$post"], 200>;
type RequestType = InferRequestType<typeof client.api.ai["regenerate-section"]["$post"]>["json"];

export const useRegenerateSection = () => {
  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api.ai["regenerate-section"].$post({ json });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error((err as any).error || "Failed to regenerate section");
      }

      return await response.json();
    },
  });

  return mutation;
};
