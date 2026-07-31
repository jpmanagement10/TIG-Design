"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader,
  AlertCircle,
  Coins,
  Wand2,
  CreditCard,
  RotateCcw,
} from "lucide-react";

import { useGetCategory } from "@/features/categories/api/use-get-category";
import { useGetWizardSteps } from "@/features/wizard/api/use-get-wizard-steps";
import { useSaveBrief } from "@/features/wizard/api/use-save-brief";
import { DesignRequirement } from "@/features/wizard/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface WizardQuestion {
  id: string;
  label: string;
  type: "text" | "textarea" | "select" | "multiselect";
  required?: boolean;
  placeholder?: string;
  options?: string[];
}

interface WizardClientProps {
  idOrSlug: string;
}

export const WizardClient = ({ idOrSlug }: WizardClientProps) => {
  const router = useRouter();
  const session = useSession();
  const { data: category, isLoading: isCategoryLoading } = useGetCategory(idOrSlug);
  const { data: wizardData, isLoading: isStepsLoading } = useGetWizardSteps(idOrSlug);
  const saveBrief = useSaveBrief();

  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false);

  const DRAFT_KEY = `wizard_draft_${idOrSlug}`;

  // Restore draft from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const { answers: savedAnswers, step: savedStep } = JSON.parse(saved);
        if (savedAnswers && Object.keys(savedAnswers).length > 0) {
          setAnswers(savedAnswers);
          if (typeof savedStep === "number") setCurrentStep(savedStep);
          setHasRestoredDraft(true);
        }
      }
    } catch (e) {
      console.error("Failed to restore wizard draft:", e);
    }
  }, [DRAFT_KEY]);

  // Persist draft to localStorage on answer/step change
  useEffect(() => {
    if (Object.keys(answers).length > 0) {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ answers, step: currentStep }));
      } catch (e) {
        console.error("Failed to save wizard draft:", e);
      }
    }
  }, [answers, currentStep, DRAFT_KEY]);

  const clearDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
      setAnswers({});
      setCurrentStep(0);
      setHasRestoredDraft(false);
    } catch (e) {}
  };

  // ─── Loading ───────────────────────────────────────────────────
  if (isCategoryLoading || isStepsLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <Loader className="size-8 text-blue-600 animate-spin" />
        <p className="text-sm text-muted-foreground">Loading AI requirement wizard...</p>
      </div>
    );
  }

  if (!category && !wizardData?.category) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4 text-center">
        <AlertCircle className="size-12 text-destructive" />
        <h3 className="text-lg font-semibold">Category Not Found</h3>
        <p className="text-sm text-muted-foreground max-w-sm">
          The selected design category could not be retrieved. Please return to the dashboard.
        </p>
        <Button onClick={() => router.push("/")} variant="outline">
          <ArrowLeft className="size-4 mr-2" />
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const activeCategory = category || wizardData?.category;
  const userCredits = session.data?.user?.creditBalance ?? 100;
  const requiredCredits = activeCategory?.creditCostGen || 3;
  // Bypassed for development & testing so wizard is never blocked by credit limits
  const hasEnoughCredits = true;

  // ─── Build question list ────────────────────────────────────────
  let questions: WizardQuestion[] = [];

  if (wizardData && Array.isArray(wizardData.steps) && wizardData.steps.length > 0) {
    questions = wizardData.steps.flatMap((step: any) =>
      (step.questions || []).map((q: any) => ({
        id: q.variableKey || q.id,
        label: q.label,
        type: q.questionType === "boolean" ? "select" : (q.questionType || "text"),
        required: q.required !== false,
        placeholder: q.placeholder || "",
        options: Array.isArray(q.options) && q.options.length > 0
          ? q.options.map((o: any) => o.label || o.value || o)
          : undefined,
      }))
    );
  }

  if (questions.length === 0 && activeCategory?.wizardSchema) {
    try {
      const parsed = typeof activeCategory.wizardSchema === "string"
        ? JSON.parse(activeCategory.wizardSchema)
        : activeCategory.wizardSchema;
      questions = parsed.questions || [];
    } catch (e) {
      console.error("Failed to parse wizardSchema:", e);
    }
  }

  // Default questions if none loaded
  if (questions.length === 0) {
    questions = [
      { id: "brandName", label: "Brand / Project Name", type: "text", required: true, placeholder: "e.g., Acme Next" },
      { id: "valueProp", label: "Core Value Proposition or Headline", type: "textarea", required: true, placeholder: "What is your main hook or key benefit?" },
      { id: "styleVibe", label: "Design Vibe & Aesthetic", type: "select", required: true, options: ["Clean Minimalist", "Sleek Dark Mode", "Vibrant Editorial", "High Contrast Corporate", "Warm & Approachable", "Bold & Energetic"] },
      { id: "targetAudience", label: "Who is your target audience?", type: "text", required: false, placeholder: "e.g., SaaS founders, e-commerce brands..." },
      { id: "ctaText", label: "Call to Action (CTA) Button Text", type: "text", required: false, placeholder: "e.g., Get Started Free →" },
    ];
  }

  const currentQuestion = questions[currentStep];
  const isLastStep = currentStep === questions.length - 1;

  const isCurrentStepValid = () => {
    if (!currentQuestion?.required) return true;
    const val = answers[currentQuestion.id];
    if (Array.isArray(val)) return val.length > 0;
    return val && typeof val === "string" && val.trim().length > 0;
  };

  const onAnswerChange = (val: any) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }));
  };

  const onToggleMultiSelect = (option: string) => {
    const current = (answers[currentQuestion.id] || []) as string[];
    const next = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    onAnswerChange(next);
  };

  // ─── Submit: save brief + DesignRequirement contract ──
  const onSubmit = () => {
    const allTextAnswers = Object.entries(answers)
      .filter(([, v]) => typeof v === "string" && v.trim().length > 0)
      .map(([, v]) => v as string);

    const allSelectAnswers = Object.entries(answers)
      .filter(([, v]) => typeof v === "string" || Array.isArray(v))
      .map(([, v]) => (Array.isArray(v) ? v.join(", ") : v as string))
      .filter(Boolean);

    const brandKey = Object.keys(answers).find((k) =>
      /brand|name|company|title|project/i.test(k)
    );
    const brandName =
      (brandKey && typeof answers[brandKey] === "string" && answers[brandKey].trim())
      || allTextAnswers[0]
      || activeCategory?.name
      || "Untitled Design";

    const valuePropKey = Object.keys(answers).find((k) =>
      /value|prop|headline|tagline|description|pitch|message/i.test(k)
    );
    const valueProp =
      (valuePropKey && typeof answers[valuePropKey] === "string" && answers[valuePropKey].trim())
      || allTextAnswers[1]
      || allTextAnswers[0]
      || `A professional ${activeCategory?.name || "design"} project`;

    const styleKey = Object.keys(answers).find((k) =>
      /style|vibe|theme|aesthetic|tone|design/i.test(k)
    );
    const styleVibe =
      (styleKey && typeof answers[styleKey] === "string" && answers[styleKey].trim())
      || allSelectAnswers.find((v) =>
          /minimalist|dark|vibrant|corporate|editorial|energetic|warm/i.test(v)
        )
      || "Clean Minimalist";

    const audienceKey = Object.keys(answers).find((k) =>
      /audience|user|customer|target|persona/i.test(k)
    );
    const targetAudience =
      audienceKey && answers[audienceKey]
        ? String(answers[audienceKey])
        : undefined;

    const ctaKey = Object.keys(answers).find((k) =>
      /cta|button|action|call/i.test(k)
    );
    const ctaText =
      ctaKey && typeof answers[ctaKey] === "string"
        ? answers[ctaKey]
        : undefined;

    // Requirement Contract JSON: Pure structured data, zero prompt logic
    const requirement: DesignRequirement = {
      project: {
        name: brandName,
        industry: String(answers.industry || activeCategory?.domain || "WEB"),
        domain: (activeCategory?.domain as any) || "WEB",
        categorySlug: activeCategory?.slug,
      },
      brand: {
        name: brandName,
        coreValueProp: valueProp,
        visualVibe: styleVibe,
      },
      audience: {
        targetPersona: targetAudience || "General Audience",
      },
      style: {
        theme: styleVibe.toLowerCase().includes("dark") ? "DARK" : styleVibe.toLowerCase().includes("editorial") ? "EDITORIAL" : "LIGHT",
        layoutDensity: "balanced",
      },
      content: {
        ctaText,
        rawAnswers: answers,
      },
    };

    saveBrief.mutate(
      {
        categoryId: activeCategory?.id || idOrSlug,
        brandName,
        valueProp,
        styleVibe,
        targetAudience,
        ctaText,
        rawAnswers: answers,
        requirement,
      },
      {
        onSuccess: ({ briefId, projectId, generationId }) => {
          try {
            localStorage.removeItem(DRAFT_KEY);
          } catch (e) {}
          
          if (generationId) {
            // Restore Flow: Redirect to Concept Gallery first!
            router.push(`/concepts/${generationId}?briefId=${briefId}&projectId=${projectId}`);
          } else {
            router.push(`/editor/${projectId}?briefId=${briefId}&firstVisit=true`);
          }
        },
      }
    );
  };


  // ─── Main Wizard UI ────────────────────────────────────────────
  return (
    <div className="space-y-8 bg-card border rounded-2xl p-6 sm:p-8 shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-5">
        <div className="flex items-center gap-x-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/")}
            className="rounded-full hover:bg-accent"
          >
            <ArrowLeft className="size-5" />
          </Button>
          <div>
            <div className="flex items-center gap-x-2">
              <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                {activeCategory?.domain || "DESIGN"}
              </span>
              <span className="text-muted-foreground">•</span>
              <span className="text-xs text-muted-foreground">
                {activeCategory?.defaultWidth || 1440} × {activeCategory?.defaultHeight || 900} px
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight mt-0.5">
              {activeCategory?.name || "Design"} Wizard
            </h1>
          </div>
        </div>

        {/* Credit indicator */}
        <div className="flex items-center gap-x-2 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200/60 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 text-xs font-medium">
          <Coins className="size-4 fill-amber-500 text-amber-500" />
          <span>Requires {requiredCredits} Credits ({userCredits} available)</span>
        </div>
      </div>

      {/* Restored Draft Banner */}
      {hasRestoredDraft && (
        <div className="p-3.5 rounded-xl bg-blue-50/80 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 flex items-center justify-between text-xs text-blue-900 dark:text-blue-200">
          <div className="flex items-center gap-x-2">
            <Sparkles className="size-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Restored your saved progress. Pick up right where you left off!</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={clearDraft}
            className="h-7 text-xs text-blue-700 hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-900"
          >
            <RotateCcw className="size-3 mr-1" />
            Start Fresh
          </Button>
        </div>
      )}

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs font-medium text-muted-foreground">
          <span>Question {currentStep + 1} of {questions.length}</span>
          <span>{Math.round(((currentStep + 1) / questions.length) * 100)}% Complete</span>
        </div>
        <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-300"
            style={{ width: `${((currentStep + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Error Banner */}
      {saveBrief.isError && (
        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/30 flex items-center gap-x-3 text-destructive text-sm font-medium">
          <AlertCircle className="size-5 flex-shrink-0" />
          <span>{saveBrief.error?.message || "Failed to start design session. Check your credit balance."}</span>
        </div>
      )}

      {/* Active Question */}
      <div className="py-4 space-y-4 min-h-[220px]">
        <div className="space-y-1">
          <label className="text-lg sm:text-xl font-semibold tracking-tight block text-foreground">
            {currentQuestion.label}
            {currentQuestion.required && <span className="text-red-500 ml-1.5">*</span>}
          </label>
          {currentQuestion.placeholder && currentQuestion.type !== "text" && currentQuestion.type !== "textarea" && (
            <p className="text-xs text-muted-foreground">{currentQuestion.placeholder}</p>
          )}
        </div>

        {currentQuestion.type === "text" && (
          <Input
            value={answers[currentQuestion.id] || ""}
            onChange={(e) => onAnswerChange(e.target.value)}
            placeholder={currentQuestion.placeholder || "Enter your answer..."}
            className="h-12 text-base"
            autoFocus
          />
        )}

        {currentQuestion.type === "textarea" && (
          <Textarea
            value={answers[currentQuestion.id] || ""}
            onChange={(e) => onAnswerChange(e.target.value)}
            placeholder={currentQuestion.placeholder || "Describe in detail..."}
            rows={5}
            className="text-base leading-relaxed resize-none"
            autoFocus
          />
        )}

        {currentQuestion.type === "select" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {currentQuestion.options?.map((option) => {
              const isSelected = answers[currentQuestion.id] === option;
              return (
                <div
                  key={option}
                  onClick={() => onAnswerChange(option)}
                  className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition-all duration-150 ${
                    isSelected
                      ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/50 ring-2 ring-blue-600/20 text-blue-700 dark:text-blue-300 font-semibold shadow-sm"
                      : "hover:bg-accent/60 text-foreground"
                  }`}
                >
                  <span className="text-sm">{option}</span>
                  {isSelected && <Check className="size-4 text-blue-600" />}
                </div>
              );
            })}
          </div>
        )}

        {currentQuestion.type === "multiselect" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {currentQuestion.options?.map((option) => {
              const current = (answers[currentQuestion.id] || []) as string[];
              const isSelected = current.includes(option);
              return (
                <div
                  key={option}
                  onClick={() => onToggleMultiSelect(option)}
                  className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition-all duration-150 ${
                    isSelected
                      ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/50 ring-2 ring-blue-600/20 text-blue-700 dark:text-blue-300 font-semibold shadow-sm"
                      : "hover:bg-accent/60 text-foreground"
                  }`}
                >
                  <span className="text-sm">{option}</span>
                  {isSelected && <Check className="size-4 text-blue-600" />}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="flex items-center justify-between border-t pt-6">
        <Button
          variant="outline"
          onClick={() => setCurrentStep((prev) => Math.max(0, prev - 1))}
          disabled={currentStep === 0 || saveBrief.isPending}
          className="font-medium"
        >
          <ArrowLeft className="size-4 mr-2" />
          Previous
        </Button>

        {isLastStep ? (
          !hasEnoughCredits ? (
            <Button
              onClick={() => router.push("/billing")}
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold px-6 shadow-md"
            >
              <CreditCard className="size-4 mr-2" />
              Get Credits ({requiredCredits} needed, {userCredits} left)
            </Button>
          ) : (
            <Button
              onClick={onSubmit}
              disabled={!isCurrentStepValid() || saveBrief.isPending}
              className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:opacity-95 text-white font-semibold px-6 shadow-lg shadow-blue-500/25"
            >
              {saveBrief.isPending ? (
                <>
                  <Loader className="size-4 mr-2 animate-spin" />
                  Synthesizing Concepts...
                </>
              ) : (
                <>
                  <Wand2 className="size-4 mr-2" />
                  Synthesize Concepts ({requiredCredits} Credits)
                </>
              )}
            </Button>
          )
        ) : (
          <Button
            onClick={() => setCurrentStep((prev) => Math.min(questions.length - 1, prev + 1))}
            disabled={!isCurrentStepValid()}
            className="font-semibold px-6"
          >
            Next
            <ArrowRight className="size-4 ml-2" />
          </Button>
        )}
      </div>

      {/* Footer hint */}
      <p className="text-center text-xs text-muted-foreground pt-1">
        <Sparkles className="inline size-3 mr-1 text-blue-400" />
        Your brief will be saved and used to generate your design directly in the editor.
      </p>
    </div>
  );
};
