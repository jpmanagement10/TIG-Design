// DesignBrief Types — shared between Wizard, Editor, and Orchestrator

export interface WizardContext {
  /** Wizard-collected answers keyed by question variableKey */
  rawAnswers: Record<string, any>;
  /** The category/domain of the design */
  categoryId: string;
  categorySlug?: string;
  categoryName?: string;
}

export interface DesignBriefDTO {
  id: string;
  userId: string;
  projectId: string | null;
  categoryId: string;
  /** Human-readable brand/project name */
  brandName: string;
  /** Core value proposition headline */
  valueProp: string;
  /** Visual style preference e.g. "Sleek Dark Mode" */
  styleVibe: string;
  /** Target audience description */
  targetAudience: string;
  /** Call-to-action button text */
  ctaText: string;
  /** Full raw wizard answers */
  rawAnswers: Record<string, any>;
  /** Current generation status */
  status: "PENDING" | "GENERATING" | "COMPLETED" | "FAILED";
  createdAt: Date;
  updatedAt: Date;
}

export interface DesignRequirement {
  project: {
    name: string;
    industry: string;
    domain: "WEB" | "MARKETING" | "PRINT" | "SOCIAL" | "PRESENTATION";
    categorySlug?: string;
    goals?: string[];
  };
  brand: {
    name: string;
    tagline?: string;
    coreValueProp: string;
    visualVibe: string;
    primaryColor?: string;
    secondaryColor?: string;
  };
  audience: {
    targetPersona: string;
    demographics?: string;
  };
  pages?: Array<{
    name: string;
    path: string;
    purpose: string;
    desiredSections: string[];
  }>;
  components?: {
    preferredTypes: string[];
    excludedTypes?: string[];
  };
  style: {
    theme: "LIGHT" | "DARK" | "EDITORIAL" | "HIGH_CONTRAST";
    typographyHeading?: string;
    typographyBody?: string;
    layoutDensity: "spacious" | "balanced" | "compact";
  };
  content: {
    ctaText?: string;
    keyMessages?: string[];
    rawAnswers: Record<string, any>;
  };
  assets?: {
    uploadedImageUrls: string[];
    logoUrl?: string;
  };
  references?: {
    referenceUrls: string[];
    inspirationNotes?: string;
  };
  constraints?: {
    wcagLevel: "AA" | "AAA";
    responsiveBreakpoints: number[];
  };
  aiInstructions?: {
    customPrompt?: string;
    negativePrompt?: string;
  };
}

export interface SaveBriefInput {
  categoryId: string;
  brandName: string;
  valueProp: string;
  styleVibe: string;
  targetAudience?: string;
  ctaText?: string;
  rawAnswers: Record<string, any>;
  requirement?: DesignRequirement;
}

export interface SaveBriefResponse {
  briefId: string;
  projectId: string;
  generationId?: string;
}

