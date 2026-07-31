import React from "react";
import { Search, LayoutGrid, List, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ViewMode = "grid" | "table";
export type ResolutionFilter = "all" | "desktop" | "tablet" | "mobile";

interface ProjectFiltersProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedFilter: ResolutionFilter;
  onFilterChange: (filter: ResolutionFilter) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

export const ProjectFilters = ({
  searchQuery,
  onSearchChange,
  selectedFilter,
  onFilterChange,
  viewMode,
  onViewModeChange,
}: ProjectFiltersProps) => {
  return (
    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border shadow-sm">
      {/* Search Input */}
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
        <Input
          placeholder="Search projects by title or dimensions..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800"
        />
      </div>

      {/* Resolution Filter Pills */}
      <div className="flex items-center gap-x-1 overflow-x-auto">
        <span className="text-xs font-semibold text-slate-400 mr-2 flex items-center gap-x-1">
          <SlidersHorizontal className="size-3" /> Filter:
        </span>
        {[
          { id: "all", label: "All Canvases" },
          { id: "desktop", label: "Desktop (1920x1080)" },
          { id: "tablet", label: "Tablet" },
          { id: "mobile", label: "Mobile" },
        ].map((item) => (
          <Button
            key={item.id}
            variant={selectedFilter === item.id ? "default" : "outline"}
            size="sm"
            onClick={() => onFilterChange(item.id as ResolutionFilter)}
            className={cn(
              "text-xs h-8 px-3 rounded-full transition-all",
              selectedFilter === item.id && "bg-blue-600 hover:bg-blue-700 text-white"
            )}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {/* Grid vs Table View Mode Switcher */}
      <div className="flex items-center gap-x-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-lg border">
        <Button
          variant={viewMode === "grid" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => onViewModeChange("grid")}
          className="h-7 w-7 p-0"
          title="Grid View"
        >
          <LayoutGrid className="size-4" />
        </Button>
        <Button
          variant={viewMode === "table" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => onViewModeChange("table")}
          className="h-7 w-7 p-0"
          title="Compact Table View"
        >
          <List className="size-4" />
        </Button>
      </div>
    </div>
  );
};
