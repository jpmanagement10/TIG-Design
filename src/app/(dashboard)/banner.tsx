"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles, SlidersHorizontal, Monitor, Smartphone, Square, Presentation } from "lucide-react";

import { useCreateProject } from "@/features/projects/api/use-create-project";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const PRESETS = [
  { name: "Web Desktop", width: 1440, height: 900, icon: Monitor },
  { name: "Full HD", width: 1920, height: 1080, icon: Presentation },
  { name: "Instagram Post", width: 1080, height: 1080, icon: Square },
  { name: "Mobile Screen", width: 390, height: 844, icon: Smartphone },
];

export const Banner = () => {
  const router = useRouter();
  const mutation = useCreateProject();

  const [isOpen, setIsOpen] = useState(false);
  const [projectName, setProjectName] = useState("Untitled Project");
  const [width, setWidth] = useState(1440);
  const [height, setHeight] = useState(900);

  const onCreateCanvas = (customW?: number, customH?: number) => {
    const finalWidth = customW || width;
    const finalHeight = customH || height;

    mutation.mutate(
      {
        name: projectName || "Untitled Project",
        json: "",
        width: finalWidth,
        height: finalHeight,
      },
      {
        onSuccess: ({ data }) => {
          setIsOpen(false);
          router.push(`/editor/${data.id}`);
        },
      },
    );
  };

  return (
    <>
      <div className="text-white min-h-[240px] flex flex-col md:flex-row gap-6 p-8 items-center justify-between rounded-2xl bg-gradient-to-r from-blue-700 via-indigo-600 to-purple-600 shadow-xl relative overflow-hidden border border-white/10">
        <div className="flex items-center gap-x-6 z-10">
          <div className="rounded-2xl size-24 flex-shrink-0 items-center justify-center bg-white/15 backdrop-blur-md border border-white/20 hidden md:flex shadow-inner">
            <Sparkles className="size-12 text-white fill-white/20 animate-bounce" />
          </div>
          <div className="flex flex-col gap-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-x-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm w-fit text-xs font-medium border border-white/20">
              <Sparkles className="size-3.5 fill-amber-300 text-amber-300" />
              AI-First Marketing & Website Design Platform
            </div>
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight">
              Synthesize Multi-Concept Layouts in Seconds
            </h1>
            <p className="text-xs md:text-sm text-blue-100 leading-relaxed">
              Select a design category below to complete the adaptive AI requirement wizard, generate side-by-side layout concepts, and refine them with intelligent section regeneration.
            </p>
            <div className="flex items-center gap-x-3 pt-2">
              <Button
                onClick={() => {
                  const gridEl = document.getElementById("design-grid-section");
                  if (gridEl) gridEl.scrollIntoView({ behavior: "smooth" });
                }}
                variant="secondary"
                className="font-semibold shadow-md bg-white text-blue-700 hover:bg-blue-50 transition-all"
              >
                Select Design Type
                <ArrowRight className="size-4 ml-2" />
              </Button>
              <Button
                onClick={() => setIsOpen(true)}
                variant="outline"
                className="bg-transparent border-white/30 text-white hover:bg-white/10 hover:text-white text-xs gap-x-1.5"
              >
                <SlidersHorizontal className="size-3.5" />
                Custom Blank Canvas
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Custom Size Dialog Modal */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-x-2 text-lg">
              <SlidersHorizontal className="size-5 text-blue-600" />
              Create Blank Vector Canvas
            </DialogTitle>
            <DialogDescription className="text-xs">
              Select a resolution preset or enter custom canvas dimensions in pixels.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Project Title</label>
              <Input
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g. Acme Marketing Deck"
                className="text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-2">Quick Presets</label>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_LIST(setWidth, setHeight, width, height)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Width (px)</label>
                <Input
                  type="number"
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value))}
                  className="text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Height (px)</label>
                <Input
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  className="text-xs"
                />
              </div>
            </div>

            <Button
              onClick={() => onCreateCanvas()}
              disabled={mutation.isPending}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs mt-2"
            >
              {mutation.isPending ? "Creating Canvas..." : `Create Canvas (${width} × ${height} px)`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

function PRESET_LIST(
  setWidth: (w: number) => void, 
  setHeight: (h: number) => void,
  currentW: number,
  currentH: number
) {
  return PRESETS.map((p) => {
    const Icon = p.icon;
    const isSelected = currentW === p.width && currentH === p.height;
    return (
      <div
        key={p.name}
        onClick={() => { setWidth(p.width); setHeight(p.height); }}
        className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
          isSelected
            ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/60 text-blue-700 font-semibold"
            : "hover:bg-slate-50 text-slate-700"
        }`}
      >
        <div className="flex items-center gap-x-1.5 text-xs font-medium">
          <Icon className="size-3.5 text-blue-600" />
          <span>{p.name}</span>
        </div>
        <span className="text-[10px] text-muted-foreground block mt-0.5">{p.width} × {p.height} px</span>
      </div>
    );
  });
}
