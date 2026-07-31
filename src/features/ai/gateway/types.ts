export interface AIGatewayMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AIGatewayRequest {
  providerSlug:
    | "openai"
    | "anthropic"
    | "gemini"
    | "replicate"
    | "groq"
    | "nvidia-nim"
    | "github-models"
    | "openrouter";
  modelIdentifier: string;
  messages?: AIGatewayMessage[];
  prompt?: string; // used for image / replicate runs
  temperature?: number;
  maxTokens?: number;
  responseFormat?: "json" | "text";
  inputPayload?: Record<string, any>; // for Replicate custom inputs, images, PDFs, rerank candidates
  reasoningBudget?: number;
  enableThinking?: boolean;
}

export interface AIGatewayResponse {
  success: boolean;
  providerSlug: string;
  modelIdentifier: string;
  outputJson?: Record<string, any> | Array<any>;
  outputText?: string;
  outputImageUrl?: string;
  reasoningContent?: string;
  outputEmbedding?: number[];
  outputOcr?: {
    text: string;
    layout?: any;
    tables?: any[];
    headings?: any[];
    confidence?: number;
    images?: any[];
  };
  outputVision?: {
    components?: any[];
    spacing?: any;
    hierarchy?: any;
    colors?: string[];
    typography?: any;
    responsiveIssues?: string[];
    pageElements?: any[];
  };
  outputRerank?: {
    rankings: Array<{ index: number; score: number }>;
  };
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  latencyMs: number;
  cached?: boolean;
  error?: string;
}

export interface ProviderHealthResult {
  providerSlug: string;
  status: "HEALTHY" | "DEGRADED" | "DOWN";
  latencyMs: number;
  errorRate: number;
  message?: string;
}

export interface AIProviderAdapter {
  readonly providerSlug: string;
  execute(request: AIGatewayRequest): Promise<AIGatewayResponse>;
  checkHealth(): Promise<ProviderHealthResult>;
}
