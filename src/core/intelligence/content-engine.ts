import { ExecutionContext } from "../runtime/context";

/**
 * Structured content block model completely decoupled from presentation.
 */
export interface ContentBlock {
  readonly id: string;
  readonly type: "headline" | "paragraph" | "cta" | "testimonial" | "faq";
  readonly values: Record<string, string>; // Language -> Content mapping
  readonly localizationKeys?: Record<string, string>;
  readonly version: number;
}

/**
 * Analysis metric metrics result for copywriting block validation.
 */
export interface ReadabilityMetrics {
  readonly fleschKincaidGradeLevel: number;
  readonly wordCount: number;
  readonly sentenceCount: number;
  readonly syllableCount: number;
  readonly readingEaseScore: number; // 0 to 100
  readonly formalityScore: number; // 0 (casual) to 1 (formal)
}

/**
 * Validates generated copywriting content against organization Brand Voice configurations.
 */
export class BrandVoiceEngine {
  /**
   * Estimates Flesch-Kincaid Grade Level and Reading Ease scores.
   */
  public static calculateReadability(text: string): ReadabilityMetrics {
    if (!text || !text.trim()) {
      return {
        fleschKincaidGradeLevel: 0,
        wordCount: 0,
        sentenceCount: 0,
        syllableCount: 0,
        readingEaseScore: 100,
        formalityScore: 0.5,
      };
    }

    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const sentenceCount = Math.max(1, sentences.length);

    const words = text.trim().split(/\s+/).filter((w) => w.length > 0);
    const wordCount = Math.max(1, words.length);

    // Estimate syllable count
    let syllableCount = 0;
    for (const word of words) {
      syllableCount += this.countSyllables(word);
    }
    syllableCount = Math.max(1, syllableCount);

    // Flesch Reading Ease: 206.835 - 1.015 * (words/sentences) - 84.6 * (syllables/words)
    const readingEase = 206.835 - 1.015 * (wordCount / sentenceCount) - 84.6 * (syllableCount / wordCount);
    const readingEaseScore = Math.max(0, Math.min(100, Math.round(readingEase)));

    // Flesch-Kincaid Grade Level: 0.39 * (words/sentences) + 11.8 * (syllables/words) - 15.59
    const gradeLevel = 0.39 * (wordCount / sentenceCount) + 11.8 * (syllableCount / wordCount) - 15.59;
    const fleschKincaidGradeLevel = Math.max(0, Math.round(gradeLevel * 10) / 10);

    const formalityScore = this.estimateFormalityScore(text);

    return {
      fleschKincaidGradeLevel,
      wordCount,
      sentenceCount,
      syllableCount,
      readingEaseScore,
      formalityScore,
    };
  }

  /**
   * Assesses content compliance against tone restrictions and formality limits.
   */
  public static validateContent(
    text: string,
    toneProfile: {
      readonly tone: string;
      readonly forbiddenPhrases: string[];
      readonly formalityMin: number; // 0 to 1
    }
  ): string[] {
    const issues: string[] = [];

    // 1. Scan for forbidden terminology
    for (const phrase of toneProfile.forbiddenPhrases) {
      if (text.toLowerCase().includes(phrase.toLowerCase())) {
        issues.push(`BrandVoiceEngine: Found forbidden phrase: '${phrase}'`);
      }
    }

    // 2. Scan for formality constraint violations
    const metrics = this.calculateReadability(text);
    if (metrics.formalityScore < toneProfile.formalityMin) {
      issues.push(
        `BrandVoiceEngine: Formality score ${metrics.formalityScore.toFixed(2)} is below minimum allowed tone target ${toneProfile.formalityMin}.`
      );
    }

    return issues;
  }

  private static countSyllables(word: string): number {
    const cleanWord = word.toLowerCase().replace(/[^a-z]/g, "");
    if (cleanWord.length <= 3) return 1;
    const matches = cleanWord.match(/[aeiouy]{1,2}/g);
    let count = matches ? matches.length : 1;
    if (cleanWord.endsWith("e") && !cleanWord.endsWith("le")) {
      count--;
    }
    return Math.max(1, count);
  }

  private static estimateFormalityScore(text: string): number {
    const lower = text.toLowerCase();
    const casualIndicators = ["lol", "hey", "cool", "super", "omg", "stuff", "guys", "kinda", "gonna", "wanna", "!"];
    const formalIndicators = ["furthermore", "consequently", "whereas", "hereby", "strategic", "enterprise", "leverage"];

    let casualCount = 0;
    let formalCount = 0;

    for (const word of casualIndicators) {
      if (lower.includes(word)) casualCount++;
    }
    for (const word of formalIndicators) {
      if (lower.includes(word)) formalCount++;
    }

    const net = formalCount - casualCount;
    if (net >= 2) return 0.9;
    if (net === 1) return 0.75;
    if (net === 0) return 0.5;
    if (net === -1) return 0.3;
    return 0.1;
  }
}
