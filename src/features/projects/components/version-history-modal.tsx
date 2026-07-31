import React from "react";
import { History, RotateCcw, Clock, CheckCircle2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface VersionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId?: string;
  onRestoreVersion?: (versionId: string) => void;
}

export const VersionHistoryModal = ({
  isOpen,
  onClose,
  projectId,
  onRestoreVersion,
}: VersionHistoryModalProps) => {
  const versions = [
    {
      id: "v-3",
      timestamp: "Today at 07:45 PM",
      author: "Alex Rivera",
      label: "Current Version — Auto Layout Engine Upgrade",
      isCurrent: true,
    },
    {
      id: "v-2",
      timestamp: "Yesterday at 04:30 PM",
      author: "Sarah Chen",
      label: "Multi-Resolution Export & PDF Document Preset",
      isCurrent: false,
    },
    {
      id: "v-1",
      timestamp: "July 18, 2026 at 11:20 AM",
      author: "Alex Rivera",
      label: "Initial Concept Generator Snapshot",
      isCurrent: false,
    },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-x-2">
            <History className="size-5 text-blue-500" /> Version History
          </DialogTitle>
          <DialogDescription>
            Inspect and restore previous canvas drafts for this project.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-4">
          {versions.map((ver) => (
            <div
              key={ver.id}
              className={`p-4 rounded-xl border flex items-center justify-between transition-colors ${
                ver.isCurrent
                  ? "bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800"
                  : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-x-2">
                  <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    {ver.label}
                  </span>
                  {ver.isCurrent && (
                    <span className="text-[10px] bg-blue-600 text-white font-bold px-2 py-0.5 rounded-full flex items-center gap-x-1">
                      <CheckCircle2 className="size-3" /> Live
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 flex items-center gap-x-1">
                  <Clock className="size-3" /> {ver.timestamp} • {ver.author}
                </p>
              </div>

              {!ver.isCurrent && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (onRestoreVersion) onRestoreVersion(ver.id);
                    onClose();
                  }}
                  className="gap-x-1 text-xs"
                >
                  <RotateCcw className="size-3" /> Restore
                </Button>
              )}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
