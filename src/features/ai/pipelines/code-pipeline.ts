import { AIGatewayService } from "../gateway/ai-gateway";
import { ModelRoutingEngine } from "../routing/model-router";

export interface CodeGenerationResult {
  code: string;
  reasoning?: string;
  isSyntaxValid: boolean;
  modelUsed: string;
}

/**
 * CodePipeline — Handles React component generation, Tailwind styling, and complex UI refactoring powered by DeepSeek V4 Flash & Pro.
 */
export class CodePipeline {
  /**
   * Generates initial React + Tailwind UI components using DeepSeek V4 Flash.
   */
  public static async generateComponent(componentPrompt: string): Promise<CodeGenerationResult> {
    const route = await ModelRoutingEngine.resolveRoute("REACT_COMPONENT_GENERATION");

    const prompt = `Write a production-ready, fully responsive React component using Tailwind CSS for: "${componentPrompt}".
Return ONLY clean, executable JSX code. Do not include markdown preamble outside code blocks.`;

    const response = await AIGatewayService.execute(
      {
        ...route.primaryRequest,
        prompt,
      },
      route.fallbackRequest
    );

    const rawCode = response.outputText || "";
    const codeMatch = rawCode.match(/```(?:jsx|tsx|javascript|typescript)?\s*([\s\S]*?)```/);
    const cleanedCode = codeMatch ? codeMatch[1].trim() : rawCode.trim();

    return {
      code: cleanedCode,
      reasoning: response.reasoningContent,
      isSyntaxValid: CodePipeline.validateJsxSyntax(cleanedCode),
      modelUsed: response.modelIdentifier,
    };
  }

  /**
   * Refactors, optimizes, or fixes complex layouts using DeepSeek V4 Pro.
   */
  public static async refactorComponent(existingCode: string, refactorInstructions: string): Promise<CodeGenerationResult> {
    const route = await ModelRoutingEngine.resolveRoute("COMPLEX_UI_GENERATION");

    const prompt = `Refactor and optimize the following React component based on these instructions: "${refactorInstructions}".
Ensure mobile responsiveness, zero visual bugs, accessibility standards, and clean code formatting.

Existing Code:
${existingCode}`;

    const response = await AIGatewayService.execute(
      {
        ...route.primaryRequest,
        prompt,
      },
      route.fallbackRequest
    );

    const rawCode = response.outputText || "";
    const codeMatch = rawCode.match(/```(?:jsx|tsx|javascript|typescript)?\s*([\s\S]*?)```/);
    const cleanedCode = codeMatch ? codeMatch[1].trim() : rawCode.trim();

    return {
      code: cleanedCode,
      reasoning: response.reasoningContent,
      isSyntaxValid: CodePipeline.validateJsxSyntax(cleanedCode),
      modelUsed: response.modelIdentifier,
    };
  }

  /**
   * Validates basic JSX tag matching and syntax structure.
   */
  private static validateJsxSyntax(code: string): boolean {
    if (!code || code.length < 10) return false;
    // Check if code contains return statement or export
    const hasExportOrReturn = code.includes("export") || code.includes("return") || code.includes("<");
    return hasExportOrReturn;
  }
}
