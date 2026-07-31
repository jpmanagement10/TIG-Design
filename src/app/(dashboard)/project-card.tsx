import React from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { CopyIcon, MoreHorizontal, Trash, History, ExternalLink, Monitor, Smartphone, Tablet } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ProjectCardProps {
  project: {
    id: string;
    name: string;
    width: number;
    height: number;
    thumbnailUrl?: string | null;
    updatedAt: string | Date;
  };
  onCopy: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenHistory?: (id: string) => void;
}

export const ProjectCard = ({ project, onCopy, onDelete, onOpenHistory }: ProjectCardProps) => {
  const router = useRouter();

  const getDeviceIcon = () => {
    if (project.width >= 1200) return <Monitor className="size-3 mr-1" />;
    if (project.width >= 700) return <Tablet className="size-3 mr-1" />;
    return <Smartphone className="size-3 mr-1" />;
  };

  return (
    <div className="group relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between">
      {/* Thumbnail Card Preview Container */}
      <div
        onClick={() => router.push(`/editor/${project.id}`)}
        className="relative aspect-video w-full bg-slate-950 flex items-center justify-center cursor-pointer overflow-hidden group-hover:scale-[1.02] transition-transform duration-300"
      >
        {project.thumbnailUrl ? (
          <img
            src={project.thumbnailUrl}
            alt={project.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-y-2 text-slate-500">
            <div className="p-4 rounded-full bg-slate-900 border border-slate-800">
              {getDeviceIcon()}
            </div>
            <span className="text-xs font-mono">
              {project.width} × {project.height} px
            </span>
          </div>
        )}

        {/* Hover Overlay Button */}
        <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Button size="sm" className="bg-white/90 hover:bg-white text-slate-900 font-bold gap-x-1 shadow-lg">
            Open Spatial Canvas <ExternalLink className="size-3" />
          </Button>
        </div>

        {/* Dimension Badge */}
        <Badge variant="secondary" className="absolute bottom-2 left-2 text-[10px] bg-slate-900/80 backdrop-blur text-slate-300 border-slate-700">
          {getDeviceIcon()}
          {project.width}x{project.height}
        </Badge>
      </div>

      {/* Card Info & Actions */}
      <div className="p-4 flex items-center justify-between">
        <div className="space-y-1 overflow-hidden pr-2">
          <h4
            onClick={() => router.push(`/editor/${project.id}`)}
            className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate cursor-pointer hover:text-blue-600 transition-colors"
          >
            {project.name}
          </h4>
          <p className="text-xs text-slate-400">
            Updated {formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true })}
          </p>
        </div>

        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="h-8 w-8 text-slate-400 hover:text-slate-100">
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => onCopy(project.id)}
            >
              <CopyIcon className="size-4 mr-2" /> Make a copy
            </DropdownMenuItem>
            {onOpenHistory && (
              <DropdownMenuItem
                className="cursor-pointer"
                onClick={() => onOpenHistory(project.id)}
              >
                <History className="size-4 mr-2" /> Version History
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              className="cursor-pointer text-red-500 focus:text-red-500"
              onClick={() => onDelete(project.id)}
            >
              <Trash className="size-4 mr-2" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};
