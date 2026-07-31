import { IAIGateway } from "@/core/contracts";
import { ExecutionContext } from "@/core/runtime/context";
import { AIGatewayService } from "@/features/ai/gateway/ai-gateway";
import { AIGatewayRequest } from "@/features/ai/gateway/types";

/**
 * Concrete implementation of the IAIGateway contract.
 * Wraps dynamic multi-provider intelligence routing and health logs.
 */
export class ConcreteAIGateway implements IAIGateway {
  /**
   * Executes a scheduled AI task with provider-agnostic request parameters.
   */
  public async executeTask<TReq, TRes>(
    taskCode: string,
    request: TReq,
    context: ExecutionContext
  ): Promise<TRes> {
    const gatewayRequest = request as unknown as AIGatewayRequest;
    const response = await AIGatewayService.execute(gatewayRequest);
    return response as unknown as TRes;
  }
}
