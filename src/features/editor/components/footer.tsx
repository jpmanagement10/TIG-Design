import { Minimize, ZoomIn, ZoomOut, ShieldCheck, Activity } from "lucide-react";

import { Editor } from "@/features/editor/types";

import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";

interface FooterProps {
  editor: Editor | undefined;
}

export const Footer = ({ editor }: FooterProps) => {
  return (
    <footer className="h-[52px] border-t bg-white w-full flex items-center justify-between overflow-x-auto z-[49] p-2 gap-x-1 shrink-0 px-4">
      {/* Left side: Platform OS status badges */}
      <div className="flex items-center gap-x-2 text-xs">
        <span className="inline-flex items-center gap-x-1 text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2.5 py-1 rounded-full font-medium">
          <ShieldCheck className="size-3.5" /> Platform OS Online
        </span>
        <span className="inline-flex items-center gap-x-1 text-blue-700 bg-blue-50 border border-blue-200/60 px-2.5 py-1 rounded-full font-medium">
          <Activity className="size-3.5" /> WCAG 2.1 Compliant
        </span>
      </div>

      {/* Right side: Canvas zoom controls */}
      <div className="flex items-center gap-x-1">
        <Hint label="Reset" side="top" sideOffset={10}>
          <Button
            onClick={() => editor?.autoZoom()}
            size="icon"
            variant="ghost"
            className="h-full"
          >
            <Minimize className="size-4" />
          </Button>
        </Hint>
        <Hint label="Zoom in" side="top" sideOffset={10}>
          <Button
            onClick={() => editor?.zoomIn()}
            size="icon"
            variant="ghost"
            className="h-full"
          >
            <ZoomIn className="size-4" />
          </Button>
        </Hint>
        <Hint label="Zoom out" side="top" sideOffset={10}>
          <Button
            onClick={() => editor?.zoomOut()}
            size="icon"
            variant="ghost"
            className="h-full"
          >
            <ZoomOut className="size-4" />
          </Button>
        </Hint>
      </div>
    </footer>
  );
};
