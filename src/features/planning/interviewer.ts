import { AIGatewayService } from "@/features/ai/gateway/ai-gateway";
import { ModelRoutingEngine } from "@/features/ai/routing/model-router";
import { ProjectMemoryEngine } from "@/features/ai/memory/memory-engine";

export interface ClarificationQuestion {
  questionKey: string;
  questionText: string;
  questionType: "select" | "text" | "multiselect";
  suggestedOptions?: string[];
  rationale: string;
}

export interface InterviewerAnalysisResult {
  isAmbiguous: boolean;
  confidenceScore: number;
  summary: string;
  clarificationQuestions: ClarificationQuestion[];
}

export interface AnalyzeRequirementsInput {
  prompt?: string;
  categoryName?: string;
  currentAnswers?: Record<string, any>;
  workspaceId?: string | null;
}

export class AIInterviewerEngine {
  /**
   * Analyzes user prompt and wizard answers to detect ambiguity, missing design tokens,
   * or underspecified requirements, returning actionable clarifying questions.
   */
  static async analyzeRequirements(input: AnalyzeRequirementsInput): Promise<InterviewerAnalysisResult> {
    const { prompt = "", categoryName = "Digital Product", currentAnswers = {}, workspaceId = null } = input;

    // Evaluate heuristic completeness
    const keys = Object.keys(currentAnswers);
    const hasBrandName = keys.some((k) => k.toLowerCase().includes("brand") || k.toLowerCase().includes("name") || currentAnswers[k]?.length > 2);
    const hasStyleOrTone = keys.some((k) => k.toLowerCase().includes("style") || k.toLowerCase().includes("vibe") || k.toLowerCase().includes("tone") || k.toLowerCase().includes("color"));
    const hasValueProp = keys.some((k) => k.toLowerCase().includes("value") || k.toLowerCase().includes("headline") || k.toLowerCase().includes("prop") || (typeof currentAnswers[k] === "string" && currentAnswers[k].length > 15));
    const promptLength = prompt.trim().length;

    let baseScore = 40;
    if (hasBrandName) baseScore += 20;
    if (hasStyleOrTone) baseScore += 20;
    if (hasValueProp) baseScore += 20;
    if (promptLength > 50) baseScore += 10;

    const confidenceScore = Math.min(100, baseScore);
    const isAmbiguous = confidenceScore < 80;

    // If confidence is already high (>= 80), return clean approval
    if (!isAmbiguous) {
      return {
        isAmbiguous: false,
        confidenceScore,
        summary: "Requirements are well-specified and ready for multi-concept synthesis.",
        clarificationQuestions: [],
      };
    }

    // Otherwise, synthesize targeted clarifying questions via AI Gateway
    try {
      const systemContext = await ProjectMemoryEngine.buildSystemContextPrompt(workspaceId, `Analyzing requirement completeness for ${categoryName}`);
      const routePlan = await ModelRoutingEngine.resolveRoute("COPYWRITING");

      const promptPayload = `Analyze these user project requirements for "${categoryName}":
User Prompt: "${prompt}"
Current Answers: ${JSON.stringify(currentAnswers, null, 2)}

Identify what critical design or business parameters are underspecified (e.g. visual vibe, color palette, primary conversion goal, target audience).
Return valid JSON adhering strictly to this schema:
{
  "summary": "Brief diagnosis of what is missing",
  "questions": [
    {
      "questionKey": "string (e.g., target_audience_clarification)",
      "questionText": "Clear, engaging question asking the user for specific guidance",
      "questionType": "select",
      "suggestedOptions": ["Option A", "Option B", "Option C"],
      "rationale": "Why this clarification improves concept conversion and quality"
    }
  ]
}`;

      const res = await AIGatewayService.execute({
        ...routePlan.primaryRequest,
        messages: [
          { role: "system" as const, content: `${systemContext}\nYou are an expert AI Design Interviewer.` },
          { role: "user" as const, content: promptPayload },
        ],
        prompt: promptPayload,
      });

      if (res.outputJson && !Array.isArray(res.outputJson) && Array.isArray(res.outputJson.questions)) {
        return {
          isAmbiguous: true,
          confidenceScore,
          summary: typeof res.outputJson.summary === "string" ? res.outputJson.summary : "Additional clarification will significantly improve design precision.",
          clarificationQuestions: res.outputJson.questions.slice(0, 3),
        };
      }
    } catch (err) {
      console.warn("AI Interviewer Gateway error, using heuristic clarification fallback:", err);
    }

    // Heuristic fallback clarification questions if model request fails
    const fallbackQuestions: ClarificationQuestion[] = [];
    if (!hasStyleOrTone) {
      fallbackQuestions.push({
        questionKey: "clarify_visual_vibe",
        questionText: `What primary visual mood best aligns with your goals for this ${categoryName}?`,
        questionType: "select",
        suggestedOptions: ["Clean & Minimalist Tech", "Sleek Dark Mode & Glassmorphism", "Vibrant Editorial & Creative", "Corporate High-Trust"],
        rationale: "Ensures color tokens and typography hierarchy match brand perception.",
      });
    }
    if (!hasValueProp) {
      fallbackQuestions.push({
        questionKey: "clarify_conversion_goal",
        questionText: "What is the single most important action a visitor should take on this design?",
        questionType: "select",
        suggestedOptions: ["Sign up for a free trial or account", "Request a demo or contact sales", "Make an immediate product purchase", "Download a lead magnet or whitepaper"],
        rationale: "Directs CTA placement and hero section layout structure.",
      });
    }
    if (!hasBrandName) {
      fallbackQuestions.push({
        questionKey: "clarify_brand_identity",
        questionText: "What is the official name of the brand or product being featured?",
        questionType: "text",
        rationale: "Provides contextual naming for headers, navigation, and footer branding.",
      });
    }

    return {
      isAmbiguous: true,
      confidenceScore,
      summary: "We noticed a few underspecified details. Clarifying these will help our AI agents build higher-converting layout concepts.",
      clarificationQuestions: fallbackQuestions.slice(0, 3),
    };
  }

  /**
   * Merges user clarification responses back into the answers payload and recalculates readiness.
   */
  static refineAnswers(currentAnswers: Record<string, any>, userClarifications: Record<string, any>): Record<string, any> {
    const merged = { ...currentAnswers };

    for (const [key, val] of Object.entries(userClarifications)) {
      if (val !== undefined && val !== null && val !== "") {
        merged[key] = val;
        // Also map standard clarification keys to common variables
        if (key.includes("visual_vibe") || key.includes("style")) merged.styleVibe = val;
        if (key.includes("conversion_goal") || key.includes("cta")) merged.ctaGoal = val;
        if (key.includes("brand_identity") || key.includes("name")) merged.brandName = val;
      }
    }

    return merged;
  }
}
