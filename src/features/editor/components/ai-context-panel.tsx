"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  Sparkles,
  Wand2,
  RefreshCw,
  X,
  ChevronDown,
  ChevronRight,
  Loader,
  CheckCircle,
  AlertCircle,
  Zap,
  Target,
  Palette,
  Users,
  MousePointerClick,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { DesignBriefDTO } from "@/features/wizard/types";

interface GenerationStage {
  key: string;
  label: string;
  desc: string;
}

const STAGES: GenerationStage[] = [
  { key: "BUSINESS_BRIEF", label: "Business Analysis", desc: "Extracting goals & audience" },
  { key: "BRAND_STRATEGIST", label: "Brand Strategy", desc: "Mapping visual style & typography" },
  { key: "UX_PLANNER", label: "UX Architecture", desc: "Structuring section hierarchy" },
  { key: "COPYWRITER", label: "Copywriting", desc: "Synthesizing headlines & copy" },
  { key: "UI_DESIGNER", label: "UI Generation", desc: "Building layout nodes" },
  { key: "FINAL_ASSEMBLY", label: "Canvas Assembly", desc: "Compiling to canvas" },
];

interface AIContextPanelProps {
  brief: DesignBriefDTO;
  projectId: string;
  /** True when the editor was just created from the wizard (first-ever visit) */
  isFirstVisit: boolean;
  /** Callback when generation completes so Editor can refresh canvas */
  onGenerationComplete?: () => void;
}

type GenStatus = "idle" | "generating" | "completed" | "failed";

export const AIContextPanel = ({
  brief,
  projectId,
  isFirstVisit,
  onGenerationComplete,
}: AIContextPanelProps) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [genStatus, setGenStatus] = useState<GenStatus>("idle");
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [progress, setProgress] = useState({ percent: 0, stage: "", message: "" });
  const [errorMsg, setErrorMsg] = useState("");
  const [reprompt, setReprompt] = useState("");
  const [isRepromptOpen, setIsRepromptOpen] = useState(false);
  const autoStartFired = useRef(false);
  const pollTimer = useRef<NodeJS.Timeout | undefined>(undefined);

  // ─── Auto-generate on first visit (500ms delay for canvas init) ───
  useEffect(() => {
    if (!isFirstVisit || autoStartFired.current) return;
    autoStartFired.current = true;
    const t = setTimeout(() => triggerGeneration(), 800);
    return () => clearTimeout(t);
  }, [isFirstVisit]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Job polling ──────────────────────────────────────────────
  useEffect(() => {
    if (!activeJobId || genStatus !== "generating") return;

    const poll = async () => {
      try {
        const res = await fetch(`/api/editor/generate/jobs/${activeJobId}`);
        if (!res.ok) throw new Error("Poll failed");
        const { data } = await res.json();

        setProgress({
          percent: data.percent || 0,
          stage: data.stage || "",
          message: data.message || "",
        });

        if (data.status === "COMPLETED") {
          setGenStatus("completed");
          onGenerationComplete?.();
          return;
        }
        if (data.status === "FAILED") {
          setGenStatus("failed");
          setErrorMsg(data.errorMessage || "Generation failed. Please try again.");
          return;
        }

        // Keep polling
        pollTimer.current = setTimeout(poll, 1200);
      } catch {
        pollTimer.current = setTimeout(poll, 2000);
      }
    };

    poll();
    return () => clearTimeout(pollTimer.current);
  }, [activeJobId, genStatus, onGenerationComplete]);

  // ─── Trigger generation ───────────────────────────────────────
  const triggerGeneration = useCallback(async (customPrompt?: string) => {
    setGenStatus("generating");
    setErrorMsg("");
    setProgress({ percent: 0, stage: "QUEUED", message: "Initializing AI generation engine..." });

    if (typeof window !== "undefined") {
      localStorage.removeItem(`project_draft_${projectId}`);
    }

    try {
      const res = await fetch("/api/editor/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          briefId: brief.id,
          userPrompt: customPrompt || undefined,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as any)?.error || "Failed to start generation");
      }

      const { data } = await res.json();
      setActiveJobId(data.jobId);
    } catch (e: any) {
      setGenStatus("failed");
      setErrorMsg(e?.message || "Failed to start generation");
    }
  }, [projectId, brief.id]);

  const handleCancel = useCallback(() => {
    clearTimeout(pollTimer.current);
    setGenStatus("idle");
    setActiveJobId(null);
    setProgress({ percent: 0, stage: "", message: "" });
    autoStartFired.current = true; // prevent re-triggering
  }, []);

  const handleRepromptSubmit = () => {
    if (!reprompt.trim()) return;
    setReprompt("");
    setIsRepromptOpen(false);
    triggerGeneration(reprompt.trim());
  };

  // ─── Render ───────────────────────────────────────────────────
  return (
    <div className="w-[300px] flex-shrink-0 bg-slate-900 border-l border-slate-800 flex flex-col text-white overflow-hidden">
      {/* Panel Header */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b border-slate-800 cursor-pointer hover:bg-slate-800/50 transition-colors"
        onClick={() => setIsExpanded((p) => !p)}
      >
        <div className="flex items-center gap-x-2">
          <div className="p-1 bg-purple-600/20 rounded-md border border-purple-500/30">
            <Sparkles className="size-3.5 text-purple-400" />
          </div>
          <span className="text-sm font-semibold text-white">AI Context</span>
          {genStatus === "generating" && (
            <Badge className="bg-blue-600/20 text-blue-400 border border-blue-500/30 text-[9px] px-1.5 py-0 animate-pulse">
              GENERATING
            </Badge>
          )}
          {genStatus === "completed" && (
            <Badge className="bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 text-[9px] px-1.5 py-0">
              DONE
            </Badge>
          )}
        </div>
        {isExpanded ? <ChevronDown className="size-4 text-slate-400" /> : <ChevronRight className="size-4 text-slate-400" />}
      </div>

      {isExpanded && (
        <div className="flex-1 overflow-y-auto flex flex-col">
          {/* Brief Summary */}
          <div className="p-4 space-y-3 border-b border-slate-800/60">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Design Brief</h3>

            <BriefRow icon={<Target className="size-3.5 text-blue-400" />} label="Brand" value={brief.brandName} />
            <BriefRow icon={<Zap className="size-3.5 text-yellow-400" />} label="Value Prop" value={brief.valueProp} truncate />
            <BriefRow icon={<Palette className="size-3.5 text-purple-400" />} label="Style" value={brief.styleVibe} />
            {brief.targetAudience && (
              <BriefRow icon={<Users className="size-3.5 text-emerald-400" />} label="Audience" value={brief.targetAudience} truncate />
            )}
            {brief.ctaText && (
              <BriefRow icon={<MousePointerClick className="size-3.5 text-pink-400" />} label="CTA" value={brief.ctaText} />
            )}
          </div>

          {/* Generation Status / Controls */}
          <div className="p-4 space-y-4 flex-1">
            {/* IDLE */}
            {genStatus === "idle" && (
              <div className="space-y-3">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Your design brief is ready. Click below to generate your design directly onto the canvas.
                </p>
                <Button
                  onClick={() => triggerGeneration()}
                  className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:opacity-90 text-white font-semibold text-sm shadow-lg shadow-purple-500/20"
                >
                  <Wand2 className="size-4 mr-2" />
                  Generate Design
                </Button>
              </div>
            )}

            {/* GENERATING */}
            {genStatus === "generating" && (
              <div className="space-y-4">
                {/* Circular progress */}
                <div className="flex flex-col items-center gap-y-3 py-2">
                  <div className="relative size-20 flex items-center justify-center">
                    <svg className="absolute inset-0 size-full -rotate-90" viewBox="0 0 80 80">
                      <circle cx="40" cy="40" r="34" strokeWidth="5" stroke="#1e293b" fill="transparent" />
                      <circle
                        cx="40" cy="40" r="34" strokeWidth="5"
                        stroke="url(#panelGradient)"
                        fill="transparent"
                        strokeDasharray={2 * Math.PI * 34}
                        strokeDashoffset={2 * Math.PI * 34 * (1 - progress.percent / 100)}
                        strokeLinecap="round"
                        className="transition-all duration-500"
                      />
                      <defs>
                        <linearGradient id="panelGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#a855f7" />
                          <stop offset="100%" stopColor="#3b82f6" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="text-center">
                      <span className="text-lg font-extrabold">{progress.percent}%</span>
                    </div>
                  </div>
                  <Badge className="bg-purple-600/20 text-purple-400 border border-purple-500/30 font-mono text-[10px]">
                    {progress.stage || "INITIALIZING"}
                  </Badge>
                </div>

                {/* Stage list */}
                <div className="space-y-2">
                  {STAGES.map((s, idx) => {
                    const activeIdx = STAGES.findIndex((x) => x.key === progress.stage);
                    const isDone = idx < activeIdx;
                    const isActive = idx === activeIdx;
                    return (
                      <div key={s.key} className="flex items-start gap-x-2.5 text-xs">
                        <div className="mt-0.5 flex-shrink-0">
                          {isDone ? (
                            <CheckCircle className="size-4 text-emerald-500" />
                          ) : isActive ? (
                            <Loader className="size-4 text-blue-400 animate-spin" />
                          ) : (
                            <div className="size-4 rounded-full border border-slate-700 flex items-center justify-center text-[9px] text-slate-500 font-bold">
                              {idx + 1}
                            </div>
                          )}
                        </div>
                        <div>
                          <span className={`font-semibold block ${isActive ? "text-blue-400" : isDone ? "text-emerald-400" : "text-slate-500"}`}>
                            {s.label}
                          </span>
                          <span className="text-slate-500 text-[10px]">{s.desc}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCancel}
                  className="w-full border-slate-700 text-slate-300 hover:bg-slate-800 text-xs mt-2"
                >
                  <X className="size-3 mr-1.5" />
                  Cancel
                </Button>
              </div>
            )}

            {/* COMPLETED */}
            {genStatus === "completed" && (
              <div className="space-y-3">
                <div className="flex flex-col items-center gap-y-2 py-3">
                  <CheckCircle className="size-10 text-emerald-500" />
                  <p className="text-sm font-semibold text-white">Design Generated!</p>
                  <p className="text-xs text-slate-400 text-center leading-relaxed">
                    Your canvas has been populated. Use the Re-prompt field to refine any section.
                  </p>
                </div>

                {/* Re-prompt input */}
                {isRepromptOpen ? (
                  <div className="space-y-2">
                    <Textarea
                      value={reprompt}
                      onChange={(e) => setReprompt(e.target.value)}
                      placeholder="e.g. Make the hero section darker and more minimal..."
                      rows={3}
                      className="text-xs bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 resize-none"
                      autoFocus
                    />
                    <div className="flex gap-x-2">
                      <Button
                        size="sm"
                        onClick={handleRepromptSubmit}
                        disabled={!reprompt.trim()}
                        className="flex-1 bg-purple-600 hover:bg-purple-500 text-white text-xs"
                      >
                        <Sparkles className="size-3 mr-1.5" />
                        Apply
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setIsRepromptOpen(false)}
                        className="border-slate-700 text-slate-300 text-xs"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setIsRepromptOpen(true)}
                      className="w-full border-slate-700 text-slate-300 hover:bg-slate-800 text-xs"
                    >
                      <Sparkles className="size-3 mr-1.5" />
                      Re-prompt / Refine
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => triggerGeneration()}
                      className="w-full border-slate-700 text-slate-300 hover:bg-slate-800 text-xs"
                    >
                      <RefreshCw className="size-3 mr-1.5" />
                      Regenerate All
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* FAILED */}
            {genStatus === "failed" && (
              <div className="space-y-3">
                <div className="flex flex-col items-center gap-y-2 py-2">
                  <AlertCircle className="size-8 text-rose-500" />
                  <p className="text-xs text-slate-300 text-center leading-relaxed">{errorMsg}</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => triggerGeneration()}
                  className="w-full bg-rose-600/80 hover:bg-rose-600 text-white text-xs"
                >
                  <RefreshCw className="size-3 mr-1.5" />
                  Retry Generation
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCancel}
                  className="w-full border-slate-700 text-slate-300 text-xs"
                >
                  Dismiss
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Helper sub-component ─────────────────────────────────────────
function BriefRow({
  icon,
  label,
  value,
  truncate,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  truncate?: boolean;
}) {
  return (
    <div className="flex items-start gap-x-2">
      <div className="mt-0.5 flex-shrink-0">{icon}</div>
      <div className="min-w-0">
        <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">{label}</span>
        <span className={`text-xs text-slate-200 leading-snug block ${truncate ? "line-clamp-2" : ""}`}>
          {value}
        </span>
      </div>
    </div>
  );
}
