import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.ai.generations[":id"]["select"]["$post"], 200>;
type RequestType = InferRequestType<typeof client.api.ai.generations[":id"]["select"]["$post"]>["json"];

export const useSelectConcept = (generationId: string) => {
  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api.ai.generations[":id"].select.$post({
        param: { id: generationId },
        json,
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error((err as any).error || "Failed to select concept");
      }

      return await response.json();
    },
  });

  return mutation;
};
