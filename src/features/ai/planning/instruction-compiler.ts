import { DesignSpecification } from "./component-planner";

export interface CompiledInstructions {
  systemPrompt: string;
  userInstruction: string;
}

export class InstructionCompiler {
  /**
   * Compiles DesignSpecification into strict model system guardrails and user instructions.
   */
  public static compile(spec: DesignSpecification, rawUserPrompt: string): CompiledInstructions {
    const isComponent = spec.taskMode === "COMPONENT";

    const systemPrompt = `
You are the Lead TigDesign UI/UX Instruction Compiler.
Your role is to process design specifications into structured JSON layouts for the TigDesign spatial canvas engine.

TASK MODE: ${spec.taskMode}
TARGET CANVAS DIMENSIONS: ${spec.canvas.width}px × ${spec.canvas.height}px
THEME PALETTE: ${spec.themeId}

TASK GUARDRAILS:
${
  isComponent
    ? `1. ISOLATED COMPONENT MODE ENABLED: The user requested ONLY a single component section (${spec.sections[0]?.type}).
2. NEVER output navbar, header, footer, or multi-section webpage structures.
3. Return EXACTLY 1 section object in the "sections" array corresponding to ${spec.sections[0]?.type}.`
    : `1. FULL PAGE MODE ENABLED: Generate full multi-section artboard layout.
2. Include section hierarchy: NAVBAR, HERO, FEATURE_GRID, PRICING, FOOTER.`
}

Return ONLY a JSON object (enclosed in \`\`\`json ... \`\`\`) matching this schema:
{
  "taskMode": "${spec.taskMode}",
  "themeId": "${spec.themeId}",
  "sections": [
    {
      "type": "${spec.sections[0]?.type || "HERO"}",
      "variant": "${spec.sections[0]?.variant || "default"}",
      "data": {
        "badge": "Short text",
        "headline": "Bold headline",
        "subheadline": "Subheadline text",
        "primaryCta": "Button label"
      }
    }
  ]
}
    `.trim();

    const userInstruction = `
Design Goal: ${rawUserPrompt}
Target Component: ${spec.sections.map((s) => s.type).join(", ")}
Theme Palette: ${spec.themeId}
Dimensions: ${spec.canvas.width}x${spec.canvas.height}
    `.trim();

    return { systemPrompt, userInstruction };
  }
}
