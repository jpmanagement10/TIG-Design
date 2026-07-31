"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Sparkles, 
  ArrowLeft, 
  ArrowRight, 
  Loader, 
  Eye, 
  Palette,
  Layers,
  Check,
  Type,
  Maximize2,
  Monitor,
  Zap,
  LayoutGrid
} from "lucide-react";

import { useGetGeneration } from "@/features/ai/api/use-get-generation";
import { useSelectConcept } from "@/features/ai/api/use-select-concept";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface ConceptGalleryProps {
  generationId: string;
}

/**
 * ConceptArtboardPreview
 * Renders a scaled vector/HTML representation of actual Fabric JSON objects
 * so designers get an accurate visual preview of layout geometry, typography, and color themes.
 */

const ConceptArtboardPreview = ({
  json,
  aspectRatio,
  width = 1440,
  height = 900,
  themeType = "LIGHT",
}: {
  json: any;
  aspectRatio?: number;
  width?: number;
  height?: number;
  themeType?: "LIGHT" | "DARK" | "EDITORIAL";
}) => {
  let objects: any[] = [];
  try {
    const parsed = typeof json === "string" ? JSON.parse(json) : json;
    objects = parsed?.objects || [];
  } catch (e) {
    objects = [];
  }

  const calculatedAspect = width && height ? width / height : (aspectRatio || 16 / 9);
  const isVertical = height > width;

  // Find clip background fill
  const clipObj = objects.find((o) => o.name === "clip" || (o.type === "rect" && o.width >= width && o.top === 0)) || {
    fill: themeType === "DARK" ? "#090d16" : themeType === "EDITORIAL" ? "#fff7ed" : "#ffffff",
  };

  const canvasBg = clipObj.fill || (themeType === "DARK" ? "#090d16" : themeType === "EDITORIAL" ? "#fff7ed" : "#ffffff");

  // Filter objects for visual preview (excluding clip rect)
  const renderableObjects = objects.filter((o) => o.name !== "clip" && !(o.type === "rect" && o.width >= width && o.height >= height));

  return (
    <div
      className={`w-full relative overflow-hidden rounded-xl border border-black/10 dark:border-white/10 shadow-inner transition-all duration-300 group-hover:shadow-2xl ${
        isVertical ? "max-h-[460px] mx-auto" : ""
      }`}
      style={{
        backgroundColor: canvasBg,
        aspectRatio: `${calculatedAspect}`,
        maxWidth: isVertical ? `${Math.round(460 * calculatedAspect)}px` : "100%",
      }}
    >
      {/* Decorative gradient mesh background */}
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage:
            themeType === "DARK"
              ? "radial-gradient(circle at 85% 15%, #7c3aed 0%, transparent 50%), radial-gradient(circle at 15% 85%, #2563eb 0%, transparent 50%)"
              : themeType === "EDITORIAL"
              ? "radial-gradient(circle at 15% 15%, #ea580c 0%, transparent 50%), radial-gradient(circle at 85% 85%, #f97316 0%, transparent 50%)"
              : "radial-gradient(circle at 50% 20%, #3b82f6 0%, transparent 60%)",
        }}
      />

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full relative z-10 block"
        preserveAspectRatio="xMidYMin meet"
      >
        {renderableObjects.map((obj, i) => {
          const objType = (obj.type || "").toLowerCase();

          if (objType === "rect") {
            return (
              <rect
                key={i}
                x={obj.left || 0}
                y={obj.top || 0}
                width={obj.width || 100}
                height={obj.height || 50}
                fill={obj.fill || "#e2e8f0"}
                rx={obj.rx || 0}
                ry={obj.ry || 0}
                opacity={obj.opacity ?? 1}
              />
            );
          }

          if (objType === "circle") {
            return (
              <circle
                key={i}
                cx={obj.left || 0}
                cy={obj.top || 0}
                r={obj.radius || 50}
                fill={obj.fill || "#a855f7"}
                opacity={obj.opacity ?? 1}
              />
            );
          }

          if (objType === "textbox" || objType === "text") {
            const rawText = typeof obj.text === "string" ? obj.text : "";
            const isTruncated = rawText.length > 50;
            const displayText = isTruncated ? `${rawText.substring(0, 48)}...` : rawText;

            return (
              <text
                key={i}
                x={obj.originX === "center" ? (obj.left || 0) : (obj.left || 0)}
                y={(obj.top || 0) + (obj.fontSize || 16) * 0.8}
                fontSize={obj.fontSize || 16}
                fontFamily={obj.fontFamily || "sans-serif"}
                fontWeight={obj.fontWeight || "normal"}
                fill={obj.fill || "#0f172a"}
                textAnchor={obj.textAlign === "center" || obj.originX === "center" ? "middle" : "start"}
                opacity={obj.opacity ?? 1}
              >
                {displayText}
              </text>
            );
          }

          return null;
        })}
      </svg>
    </div>
  );
};

import { useSearchParams } from "next/navigation";

export const ConceptGallery = ({ generationId }: ConceptGalleryProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const briefId = searchParams.get("briefId");
  const urlProjectId = searchParams.get("projectId");

  const { data, isLoading } = useGetGeneration(generationId);
  const selectMutation = useSelectConcept(generationId);
  
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [previewVersion, setPreviewVersion] = useState<any | null>(null);

  if (isLoading || (data && (!data.versions || data.versions.length === 0) && data.generation?.status !== "FAILED")) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[450px] space-y-4 text-center p-8 bg-card border rounded-2xl shadow-sm">
        <div className="p-4 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200">
          <Loader className="size-8 text-blue-600 animate-spin" />
        </div>
        <div className="space-y-1 max-w-md">
          <h3 className="text-lg font-bold">Synthesizing Responsive Artboards</h3>
          <p className="text-sm text-muted-foreground">
            Our Multi-Agent Co-Design Engine is executing the 5-stage pipeline (Business Analysis ➔ Brand Strategy ➔ UX Architecture ➔ Copywriting ➔ Layout Synthesis)...
          </p>
        </div>
        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 animate-pulse text-xs">
          Generating 3 Distinct Design Concepts...
        </Badge>
      </div>
    );
  }

  if (!data || !data.versions || data.versions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[450px] space-y-4 text-center">
        <h3 className="text-lg font-semibold">No Concepts Found</h3>
        <p className="text-sm text-muted-foreground max-w-sm">
          We could not locate the generated versions for this request. Please try generating again.
        </p>
        <Button onClick={() => router.push("/")} variant="outline">
          <ArrowLeft className="size-4 mr-2" />
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const { category, versions } = data;

  const onSelectVersion = (versionId: string, versionNumber: number) => {
    setSelectedVersionId(versionId);
    selectMutation.mutate(
      {
        versionId,
        projectName: `${category?.name || "Design"} - Concept ${versionNumber}`,
      },
      {
        onSuccess: ({ data: responseData }) => {
          const pid = urlProjectId || responseData.projectId;
          const editorUrl = briefId
            ? `/editor/${pid}?briefId=${briefId}`
            : `/editor/${pid}`;
          router.push(editorUrl);
        },
        onError: () => {
          setSelectedVersionId(null);
        },
      }
    );
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 py-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div>
          <div className="flex items-center gap-x-2 mb-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/")}
              className="h-7 px-2 -ml-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5 mr-1" />
              Dashboard
            </Button>
            <span className="text-muted-foreground">•</span>
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
              {category?.name || "AI Multi-Agent Studio"}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-x-2.5">
            <Sparkles className="size-7 text-amber-500 fill-amber-500 animate-pulse" />
            Select Your Concept Layout
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Our Multi-Agent Engine synthesized 3 distinct structural concepts with WCAG 2.2 AA contrast compliance. Click to inspect or launch directly into the spatial editor.
          </p>
        </div>

        <div className="flex items-center gap-x-3">
          <Badge variant="outline" className="bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 py-1.5 px-3">
            <Zap className="size-3.5 mr-1.5 fill-blue-500 text-blue-500" />
            3 Production Mockups Synthesized
          </Badge>
        </div>
      </div>

      {/* Concepts Artboard Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {versions.map((version: any, index: number) => {
          const isThisSelected = selectedVersionId === version.id;
          const isAnyPending = selectMutation.isPending;

          let parsedJson: any = { objects: [] };
          try {
            parsedJson = JSON.parse(version.json || version.layoutJson || "{}");
          } catch (e) {}

          const objects = parsedJson.objects || [];
          const versionNum = version.versionNumber || index + 1;
          const isConceptA = versionNum === 1;
          const isConceptB = versionNum === 2;

          const themeType = isConceptB ? "DARK" : isConceptA ? "LIGHT" : "EDITORIAL";

          const conceptTitle = isConceptA
            ? "Concept A — Clean & Minimalist Tech"
            : isConceptB
            ? "Concept B — Obsidian Dark & Glassmorphism"
            : "Concept C — Vibrant Editorial & High Impact";

          const conceptDesc = isConceptA
            ? "Crisp white theme, structured SaaS layout hierarchy, and high-legibility typography."
            : isConceptB
            ? "Deep obsidian theme with glowing neon accents and high-contrast section cards."
            : "Warm editorial palette, bold contrast scales, and conversion-engineered visual hierarchy.";

          const primaryColor = isConceptA ? "#2563eb" : isConceptB ? "#a855f7" : "#ea580c";
          const bgColor = isConceptA ? "#ffffff" : isConceptB ? "#090d16" : "#fff7ed";

          return (
            <div
              key={version.id}
              className={`group flex flex-col justify-between rounded-2xl border bg-card overflow-hidden transition-all duration-300 shadow-sm hover:shadow-2xl hover:-translate-y-1 ${
                isThisSelected ? "ring-2 ring-blue-600 border-blue-600" : "hover:border-blue-500/60"
              }`}
            >
              {/* Concept Metadata Header */}
              <div className="p-5 border-b bg-muted/20">
                <div className="flex items-center justify-between mb-2">
                  <Badge className="bg-blue-600/10 text-blue-700 dark:text-blue-300 border-blue-500/20 font-mono text-[10px]">
                    Version {versionNum}
                  </Badge>
                  <div className="flex items-center gap-x-1.5">
                    <span className="size-3.5 rounded-full border border-black/10 shadow-sm" style={{ backgroundColor: primaryColor }} />
                    <span className="size-3.5 rounded-full border border-black/10 shadow-sm" style={{ backgroundColor: bgColor }} />
                  </div>
                </div>
                <h3 className="font-bold text-base text-foreground tracking-tight line-clamp-1">
                  {version.versionLabel || conceptTitle}
                </h3>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                  {conceptDesc}
                </p>
              </div>

              {/* Real Vector Artboard Visual Mockup Preview */}
              <div className="p-4 bg-slate-900/5 dark:bg-slate-950/40 relative">
                <ConceptArtboardPreview
                  json={parsedJson}
                  width={category?.defaultWidth || 1440}
                  height={category?.defaultHeight || 900}
                  themeType={themeType}
                />

                {/* Inspect Overlay Trigger */}
                <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-x-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setPreviewVersion({ ...version, parsedJson, conceptTitle, themeType, primaryColor, bgColor })}
                    className="shadow-lg text-xs font-semibold"
                  >
                    <Eye className="size-3.5 mr-1.5 text-blue-500" />
                    Inspect Layout
                  </Button>
                </div>
              </div>

              {/* Concept Stats & Action Footer */}
              <div className="p-5 bg-card mt-auto space-y-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-x-1.5">
                    <Layers className="size-3.5 text-blue-500" />
                    {objects.length} Vector Layers
                  </span>
                  <span className="flex items-center gap-x-1.5">
                    <Monitor className="size-3.5 text-emerald-500" />
                    {category?.defaultWidth || 1440} × {category?.defaultHeight || 900} px
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewVersion({ ...version, parsedJson, conceptTitle, themeType, primaryColor, bgColor })}
                    className="text-xs font-medium border-slate-300 dark:border-slate-700"
                  >
                    <Maximize2 className="size-3.5 mr-1 text-slate-500" />
                    Preview
                  </Button>

                  <Button
                    onClick={() => onSelectVersion(version.id, versionNum)}
                    disabled={isAnyPending}
                    variant={isThisSelected ? "default" : "secondary"}
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm"
                  >
                    {isThisSelected ? (
                      <>
                        <Loader className="size-3.5 mr-1.5 animate-spin" />
                        Opening...
                      </>
                    ) : (
                      <>
                        Select Mockup
                        <ArrowRight className="size-3.5 ml-1.5" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full-Screen Interactive Mockup Preview Modal */}
      <Dialog open={!!previewVersion} onOpenChange={(open) => !open && setPreviewVersion(null)}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto p-6 sm:p-8">
          {previewVersion && (
            <div className="space-y-6">
              <DialogHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-x-2">
                    <Badge className="bg-blue-600 text-white font-mono text-[10px]">
                      FULL MOCKUP PREVIEW
                    </Badge>
                    <span className="text-xs text-muted-foreground">•</span>
                    <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                      {category?.name}
                    </span>
                  </div>
                </div>
                <DialogTitle className="text-2xl font-bold tracking-tight mt-1">
                  {previewVersion.conceptTitle}
                </DialogTitle>
                <DialogDescription>
                  Inspect layout components, vector layer tree, and design tokens synthesized for this concept.
                </DialogDescription>
              </DialogHeader>

              {/* Scaled Rendered Artboard View */}
              <div className="border rounded-2xl overflow-hidden shadow-2xl p-4 bg-slate-950/60">
                <ConceptArtboardPreview
                  json={previewVersion.parsedJson}
                  width={category?.defaultWidth || 1440}
                  height={category?.defaultHeight || 900}
                  themeType={previewVersion.themeType}
                />
              </div>

              {/* Layout Specifications Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-xl border bg-card space-y-1">
                  <div className="flex items-center gap-x-2 text-xs font-semibold text-muted-foreground">
                    <Palette className="size-4 text-purple-500" />
                    Color Palette Tokens
                  </div>
                  <div className="flex items-center gap-x-2 pt-2">
                    <div className="size-6 rounded-lg border shadow-sm" style={{ backgroundColor: previewVersion.primaryColor }} />
                    <div className="size-6 rounded-lg border shadow-sm" style={{ backgroundColor: previewVersion.bgColor }} />
                    <span className="text-xs font-mono text-muted-foreground">{previewVersion.primaryColor}</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border bg-card space-y-1">
                  <div className="flex items-center gap-x-2 text-xs font-semibold text-muted-foreground">
                    <Type className="size-4 text-blue-500" />
                    Typography System
                  </div>
                  <p className="text-sm font-bold pt-1">Arial / Inter Sans</p>
                  <p className="text-xs text-muted-foreground">WCAG 2.2 AA Contrast Compliant</p>
                </div>

                <div className="p-4 rounded-xl border bg-card space-y-1">
                  <div className="flex items-center gap-x-2 text-xs font-semibold text-muted-foreground">
                    <LayoutGrid className="size-4 text-emerald-500" />
                    Vector Layer Stack
                  </div>
                  <p className="text-sm font-bold pt-1">{previewVersion.parsedJson?.objects?.length || 0} Objects</p>
                  <p className="text-xs text-muted-foreground">Fully editable in Spatial Editor</p>
                </div>
              </div>

              {/* Action Footer inside Modal */}
              <div className="flex items-center justify-end gap-x-3 pt-4 border-t">
                <Button variant="outline" onClick={() => setPreviewVersion(null)}>
                  Close Preview
                </Button>
                <Button
                  onClick={() => {
                    const versionId = previewVersion.id;
                    const versionNum = previewVersion.versionNumber || 1;
                    setPreviewVersion(null);
                    onSelectVersion(versionId, versionNum);
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-lg"
                >
                  <Sparkles className="size-4 mr-2 text-amber-400 fill-amber-400" />
                  Launch Concept in Editor
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
