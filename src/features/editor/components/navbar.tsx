import Link from "next/link";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { CiFileOn } from "react-icons/ci";
import { BsCloudCheck, BsCloudSlash } from "react-icons/bs";
import { useFilePicker } from "use-file-picker";
import { useMutationState } from "@tanstack/react-query";
import { 
  ChevronDown, 
  ChevronLeft,
  Download, 
  Loader, 
  MousePointerClick, 
  Redo2, 
  Undo2,
  Sparkles,
  Zap
} from "lucide-react";

import { UserButton } from "@/features/auth/components/user-button";
import { OrderCheckoutModal } from "@/features/orders/components/order-checkout-modal";
import { ExportModal } from "@/features/export";
import { useSubscriptionModal } from "@/features/subscriptions/store/use-subscription-modal";

import { ActiveTool, Editor } from "@/features/editor/types";
import { Logo } from "@/features/editor/components/logo";

import { cn } from "@/lib/utils";
import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface NavbarProps {
  id: string;
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

export const Navbar = ({
  id,
  editor,
  activeTool,
  onChangeActiveTool,
}: NavbarProps) => {
  const { onOpen: onOpenSubscriptionModal } = useSubscriptionModal();
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const session = useSession();
  const userCredits = session.data?.user?.creditBalance ?? 10;

  const data = useMutationState({
    filters: {
      mutationKey: ["project", { id }],
      exact: true,
    },
    select: (mutation) => mutation.state.status,
  });

  const currentStatus = data[data.length - 1];

  const isError = currentStatus === "error";
  const isPending = currentStatus === "pending";

  const { openFilePicker } = useFilePicker({
    accept: ".json",
    onFilesSuccessfullySelected: ({ plainFiles }: any) => {
      if (plainFiles && plainFiles.length > 0) {
        const file = plainFiles[0];
        const reader = new FileReader();
        reader.readAsText(file, "UTF-8");
        reader.onload = () => {
          editor?.loadJson(reader.result as string);
        };
      }
    },
  });

  return (
    <nav className="w-full flex items-center p-4 h-[68px] gap-x-4 border-b lg:pl-[34px]">
      <div className="flex items-center gap-x-2">
        <Logo />
        <Link href="/">
          <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-foreground font-medium gap-x-1 h-8 px-2">
            <ChevronLeft className="size-3.5" />
            Dashboard
          </Button>
        </Link>
      </div>
      <div className="w-full flex items-center gap-x-1 h-full">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="ghost">
              File
              <ChevronDown className="size-4 ml-2" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-60">
            <DropdownMenuItem
              onClick={() => openFilePicker()}
              className="flex items-center gap-x-2"
            >
              <CiFileOn className="size-8" />
              <div>
                <p>Open</p>
                <p className="text-xs text-muted-foreground">
                  Open a JSON file
                </p>
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="ghost">
              Theme
              <ChevronDown className="size-4 ml-2" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-48">
            <DropdownMenuItem
              onClick={() => editor?.changeBackground("#ffffff")}
              className="flex items-center gap-x-2"
            >
              <div className="size-4 rounded-full border bg-white" />
              <span>Default Light</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor?.changeBackground("#0f172a")}
              className="flex items-center gap-x-2"
            >
              <div className="size-4 rounded-full border bg-slate-900" />
              <span>Modern Dark</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor?.changeBackground("#fffbeb")}
              className="flex items-center gap-x-2"
            >
              <div className="size-4 rounded-full border bg-amber-50" />
              <span>Editorial Warm</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor?.changeBackground("#f8fafc")}
              className="flex items-center gap-x-2"
            >
              <div className="size-4 rounded-full border bg-slate-50" />
              <span>Minimal Gray</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Separator orientation="vertical" className="mx-2" />
        <Hint label="Select" side="bottom" sideOffset={10}>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onChangeActiveTool("select")}
            className={cn(activeTool === "select" && "bg-gray-100")}
          >
            <MousePointerClick className="size-4" />
          </Button>
        </Hint>
        <Hint label="Undo" side="bottom" sideOffset={10}>
          <Button
            disabled={!editor?.canUndo()}
            variant="ghost"
            size="icon"
            onClick={() => editor?.onUndo()}
          >
            <Undo2 className="size-4" />
          </Button>
        </Hint>
        <Hint label="Redo" side="bottom" sideOffset={10}>
          <Button
            disabled={!editor?.canRedo()}
            variant="ghost"
            size="icon"
            onClick={() => editor?.onRedo()}
          >
            <Redo2 className="size-4" />
          </Button>
        </Hint>
        <Separator orientation="vertical" className="mx-2" />
        {isPending && ( 
          <div className="flex items-center gap-x-2">
            <Loader className="size-4 animate-spin text-muted-foreground" />
            <div className="text-xs text-muted-foreground">
              Saving...
            </div>
          </div>
        )}
        {!isPending && isError && ( 
          <div className="flex items-center gap-x-2">
            <BsCloudSlash className="size-[20px] text-muted-foreground" />
            <div className="text-xs text-muted-foreground">
              Failed to save
            </div>
          </div>
        )}
        {!isPending && !isError && ( 
          <div className="flex items-center gap-x-2">
            <BsCloudCheck className="size-[20px] text-muted-foreground" />
            <div className="text-xs text-muted-foreground">
              Saved
            </div>
          </div>
        )}
        <div className="ml-auto flex items-center gap-x-4">
          <Button
            size="sm"
            onClick={() => setIsOrderModalOpen(true)}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold text-xs shadow-sm gap-x-1.5 px-3"
          >
            <Sparkles className="size-3.5 fill-white" />
            Hire Pro Polish (15c)
          </Button>
          <OrderCheckoutModal
            isOpen={isOrderModalOpen}
            onClose={() => setIsOrderModalOpen(false)}
            projectId={id}
          />
          <ExportModal
            isOpen={isExportModalOpen}
            onClose={() => setIsExportModalOpen(false)}
            editor={editor}
            projectId={id}
          />
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost" className="font-semibold text-xs border border-slate-700/60 bg-slate-800/40 hover:bg-slate-800">
                Export & Code Gen
                <Download className="size-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-72 p-2 space-y-1">
              <DropdownMenuItem
                className="flex items-center gap-x-3 p-3 rounded-lg bg-blue-600/10 text-blue-400 font-medium cursor-pointer"
                onClick={() => setIsExportModalOpen(true)}
              >
                <Sparkles className="size-5 text-blue-500" />
                <div>
                  <p className="font-bold text-sm text-slate-100">AI Code & Export Studio</p>
                  <p className="text-xs text-slate-400">
                    Next.js, React, SwiftUI, Figma, WCAG 2.2 AA
                  </p>
                </div>
              </DropdownMenuItem>
              <Separator className="my-1" />
              <DropdownMenuItem
                className="flex items-center gap-x-2 cursor-pointer"
                onClick={() => editor?.saveJson()}
              >
                <CiFileOn className="size-6 text-slate-400" />
                <div>
                  <p className="text-sm">Canonical JSON</p>
                  <p className="text-xs text-muted-foreground">
                    Save raw canvas state for backup
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center gap-x-2 cursor-pointer"
                onClick={() => editor?.savePng(2)}
              >
                <CiFileOn className="size-6 text-blue-400" />
                <div>
                  <p className="text-sm font-semibold">PNG Image (Retina 2x)</p>
                  <p className="text-xs text-muted-foreground">
                    High-resolution web & social preview
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center gap-x-2 cursor-pointer"
                onClick={() => editor?.saveJpg(2)}
              >
                <CiFileOn className="size-6 text-slate-400" />
                <div>
                  <p className="text-sm">JPG Image (2x)</p>
                  <p className="text-xs text-muted-foreground">
                    Compressed raster format
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center gap-x-2 cursor-pointer"
                onClick={() => editor?.saveSvg()}
              >
                <CiFileOn className="size-6 text-purple-400" />
                <div>
                  <p className="text-sm">SVG Vector</p>
                  <p className="text-xs text-muted-foreground">
                    Scalable vector graphics
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center gap-x-2 cursor-pointer"
                onClick={() => editor?.savePdf()}
              >
                <CiFileOn className="size-6 text-emerald-400" />
                <div>
                  <p className="text-sm font-semibold">PDF Document</p>
                  <p className="text-xs text-muted-foreground">
                    Print-ready PDF document
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center gap-x-2 cursor-pointer"
                onClick={() => editor?.saveSliceRegion()}
              >
                <CiFileOn className="size-6 text-amber-400" />
                <div>
                  <p className="text-sm">Export Selected / Slice</p>
                  <p className="text-xs text-muted-foreground">
                    Export cropped bounding box
                  </p>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* AI Credit Counter Badge */}
          <Hint label={`${userCredits} AI Credits Available — Refill Plan`} side="bottom">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenSubscriptionModal()}
              className="h-8 px-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold text-xs rounded-full flex items-center gap-x-1 border border-amber-500/20"
            >
              <Zap className="size-3.5 fill-amber-500 text-amber-500 animate-pulse" />
              <span>{userCredits} Credits</span>
            </Button>
          </Hint>

          {/* Active Collaborators Presence Stack */}
          <div className="flex items-center gap-x-1 pl-2 border-l border-slate-200 dark:border-slate-800">
            <div className="flex -space-x-2 overflow-hidden">
              <Hint label="Sarah Chen (Active)" side="bottom">
                <div className="inline-block h-8 w-8 rounded-full ring-2 ring-emerald-500 bg-emerald-600 text-white font-bold text-xs flex items-center justify-center cursor-pointer shadow-md">
                  SC
                </div>
              </Hint>
              <Hint label="Marcus Vance (Active)" side="bottom">
                <div className="inline-block h-8 w-8 rounded-full ring-2 ring-purple-500 bg-purple-600 text-white font-bold text-xs flex items-center justify-center cursor-pointer shadow-md">
                  MV
                </div>
              </Hint>
              <Hint label="Elena Rostova (Idle)" side="bottom">
                <div className="inline-block h-8 w-8 rounded-full ring-2 ring-amber-500/50 bg-slate-700 text-amber-300 font-bold text-xs flex items-center justify-center cursor-pointer opacity-80">
                  ER
                </div>
              </Hint>
            </div>
            <span className="flex h-2 w-2 relative ml-1">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </div>

          <UserButton />
        </div>
      </div>
    </nav>
  );
};
