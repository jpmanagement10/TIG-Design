import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";
import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api["co-design"]["diff"]["$post"], 200>;
type RequestType = InferRequestType<typeof client.api["co-design"]["diff"]["$post"]>["json"];

export const useComputeDiff = () => {
  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api["co-design"]["diff"].$post({ json });

      if (!response.ok) {
        throw new Error("Failed to compute semantic diff");
      }

      return await response.json();
    },
  });

  return mutation;
};
