import { AIGatewayService } from "@/features/ai/gateway/ai-gateway";
import { ModelRoutingEngine } from "@/features/ai/routing/model-router";
import { CostAuditingEngine } from "@/features/ai/cost/cost-engine";
import { ProjectMemoryEngine } from "@/features/ai/memory/memory-engine";
import { SemanticTreeService } from "@/features/editor/tree-service";

export interface CoDesignChatParams {
  userId: string;
  workspaceId?: string | null;
  projectId: string;
  pageId: string;
  selectedNodeId?: string | null;
  userMessage: string;
  conversationHistory?: Array<{ role: "user" | "assistant"; content: string }>;
}

export interface CoDesignSuggestion {
  actionType: "UPDATE_NODE" | "ADD_NODE" | "DELETE_NODE" | "REPLACE_TREE" | "NO_ACTION";
  targetNodeId: string | null;
  parentNodeId?: string | null;
  proposedNodeData?: any;
  explanation: string;
}

export interface CoDesignChatResult {
  replyText: string;
  suggestion: CoDesignSuggestion | null;
  creditsConsumed: number;
  costUsd: number;
}

export class CoDesignPartnerEngine {
  public static async processUserMessage(params: CoDesignChatParams): Promise<CoDesignChatResult> {
    const { userId, workspaceId = null, projectId, pageId, selectedNodeId, userMessage, conversationHistory = [] } = params;

    const systemMemory = await ProjectMemoryEngine.buildSystemContextPrompt(workspaceId);
    const treeJson = await SemanticTreeService.getTreeJson(projectId, pageId);
    let selectedNodeContext = "None";

    if (selectedNodeId && treeJson) {
      const found = SemanticTreeService.findNodeById(treeJson, selectedNodeId);
      if (found) selectedNodeContext = JSON.stringify(found);
    }

    const coDesignPrompt = `
CURRENT PAGE SEMANTIC DESIGN TREE:
${JSON.stringify(treeJson || {}, null, 2)}

CURRENTLY SELECTED NODE CONTEXT:
${selectedNodeContext}

CONVERSATION HISTORY:
${conversationHistory.map(m => `${m.role.toUpperCase()}: ${m.content}`).join("\n")}

USER REQUEST:
${userMessage}

### INSTRUCTIONS:
Analyze the request and provide your response in two clearly structured parts:
1. A helpful, conversational reply explaining your design rationale or suggested tweak.
2. An exact JSON block (enclosed in \`\`\`json ... \`\`\`) describing the actionable modification to the semantic tree.

The JSON MUST adhere to the following schema:
{
  "actionType": "UPDATE_NODE" | "ADD_NODE" | "DELETE_NODE" | "REPLACE_TREE" | "NO_ACTION",
  "targetNodeId": "string or null",
  "parentNodeId": "string or null",
  "proposedNodeData": { ...semantic node properties... },
  "explanation": "Brief summary of changes"
}

If the user only asks a general question and no layout change is required, set actionType to "NO_ACTION".
    `.trim();

    const routePlan = await ModelRoutingEngine.resolveRoute("UI_GENERATION");

    const messages = [
      { role: "system" as const, content: systemMemory },
      { role: "user" as const, content: coDesignPrompt },
    ];

    const res = await AIGatewayService.execute(
      {
        ...routePlan.primaryRequest,
        messages,
      },
      routePlan.fallbackRequest ? {
        ...routePlan.fallbackRequest,
        messages,
      } : undefined
    );

    const tokens = res.totalTokens || 600;
    const auditRes = await CostAuditingEngine.recordUsageAndDeductCredits({
      userId,
      workspaceId,
      projectId,
      providerSlug: res.providerSlug || "openai",
      modelIdentifier: res.modelIdentifier || "gpt-4-turbo",
      promptTokens: res.promptTokens || Math.floor(tokens * 0.4),
      completionTokens: res.completionTokens || Math.floor(tokens * 0.6),
      totalTokens: tokens,
      creditCost: 1,
      transactionDescription: `Co-Design Chat: "${userMessage.substring(0, 50)}"`,
    });

    // Extract conversational reply text and JSON suggestion
    const rawContent = res.outputText || (res.outputJson ? JSON.stringify(res.outputJson) : "");
    let replyText = rawContent;
    let suggestion: CoDesignSuggestion | null = null;

    const jsonMatch = rawContent.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch && jsonMatch[1]) {
      try {
        suggestion = JSON.parse(jsonMatch[1]);
        replyText = rawContent.replace(/```json\s*[\s\S]*?\s*```/, "").trim();
      } catch (err) {
        console.error("Failed to parse co-design JSON suggestion:", err);
      }
    } else {
      // Attempt clean parse if entire output is JSON
      try {
        if (rawContent.trim().startsWith("{")) {
          suggestion = JSON.parse(rawContent.trim());
          replyText = suggestion?.explanation || "Here is the proposed design modification.";
        }
      } catch {
        suggestion = null;
      }
    }

    return {
      replyText: replyText || "I have analyzed your design and prepared recommendations based on our brand guidelines.",
      suggestion,
      creditsConsumed: 1,
      costUsd: auditRes.costUsd,
    };
  }
}

export class CoDesignEngine {
  public static async executeChat(params: CoDesignChatParams): Promise<CoDesignChatResult> {
    return CoDesignPartnerEngine.processUserMessage(params);
  }
  public static async processUserMessage(params: CoDesignChatParams): Promise<CoDesignChatResult> {
    return CoDesignPartnerEngine.processUserMessage(params);
  }
}
