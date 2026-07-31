"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { 
  AlertTriangle, 
  CopyIcon, 
  FileIcon, 
  Loader, 
  MoreHorizontal, 
  Search,
  Trash,
  History
} from "lucide-react";

import { useGetProjects } from "@/features/projects/api/use-get-projects";
import { useDeleteProject } from "@/features/projects/api/use-delete-project";
import { useDuplicateProject } from "@/features/projects/api/use-duplicate-project";
import { ProjectFilters, ViewMode, ResolutionFilter } from "./project-filters";
import { ProjectCard } from "./project-card";
import { VersionHistoryModal } from "@/features/projects/components/version-history-modal";

import {
  DropdownMenuContent,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Table,
  TableRow,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/hooks/use-confirm";

export const ProjectsSection = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<ResolutionFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedHistoryProjectId, setSelectedHistoryProjectId] = useState<string | null>(null);

  const [ConfirmDialog, confirm] = useConfirm(
    "Are you sure?",
    "You are about to delete this project.",
  );
  const duplicateMutation = useDuplicateProject();
  const removeMutation = useDeleteProject();
  const router = useRouter();

  const onCopy = (id: string) => {
    duplicateMutation.mutate({ id });
  };

  const onDelete = async (id: string) => {
    const ok = await confirm();
    if (ok) {
      removeMutation.mutate({ id });
    }
  };

  const {
    data,
    status,
    fetchNextPage,
    isFetchingNextPage,
    hasNextPage,
  } = useGetProjects();

  // Filter projects dynamically
  const allProjects = useMemo(() => {
    if (!data?.pages) return [];
    return data.pages.flatMap((page) => page.data || []);
  }, [data]);

  const filteredProjects = useMemo(() => {
    return allProjects.filter((project) => {
      const matchesSearch =
        project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        `${project.width}x${project.height}`.includes(searchQuery);

      if (!matchesSearch) return false;

      if (selectedFilter === "desktop") return project.width >= 1200;
      if (selectedFilter === "tablet") return project.width >= 700 && project.width < 1200;
      if (selectedFilter === "mobile") return project.width < 700;

      return true;
    });
  }, [allProjects, searchQuery, selectedFilter]);

  if (status === "pending") {
    return (
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">Recent projects</h3>
        <div className="flex flex-col gap-y-4 items-center justify-center h-32">
          <Loader className="size-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">Recent projects</h3>
        <div className="flex flex-col gap-y-4 items-center justify-center h-32">
          <AlertTriangle className="size-6 text-muted-foreground" />
          <p className="text-muted-foreground text-sm">Failed to load projects</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ConfirmDialog />
      <VersionHistoryModal
        isOpen={!!selectedHistoryProjectId}
        onClose={() => setSelectedHistoryProjectId(null)}
        projectId={selectedHistoryProjectId || undefined}
      />

      <div className="flex items-center justify-between">
        <h3 className="font-bold text-xl text-slate-900 dark:text-slate-100">
          Recent Projects Hub
        </h3>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
          {filteredProjects.length} Canvases
        </span>
      </div>

      {/* Filter Bar */}
      <ProjectFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedFilter={selectedFilter}
        onFilterChange={setSelectedFilter}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {/* Empty State */}
      {filteredProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900 rounded-xl border space-y-3">
          <Search className="size-8 text-slate-400" />
          <p className="font-bold text-slate-700 dark:text-slate-300">No projects match your filter</p>
          <p className="text-xs text-slate-400">Try adjusting your search terms or resolution filter.</p>
        </div>
      ) : viewMode === "grid" ? (
        /* Visual Card Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onCopy={onCopy}
              onDelete={onDelete}
              onOpenHistory={(id) => setSelectedHistoryProjectId(id)}
            />
          ))}
        </div>
      ) : (
        /* Compact Table View */
        <Table className="bg-white dark:bg-slate-900 border rounded-xl overflow-hidden">
          <TableBody>
            {filteredProjects.map((project) => (
              <TableRow key={project.id}>
                <TableCell
                  onClick={() => router.push(`/editor/${project.id}`)}
                  className="font-medium flex items-center gap-x-2 cursor-pointer"
                >
                  <FileIcon className="size-6 text-blue-500" />
                  {project.name}
                </TableCell>
                <TableCell
                  onClick={() => router.push(`/editor/${project.id}`)}
                  className="hidden md:table-cell cursor-pointer"
                >
                  {project.width} x {project.height} px
                </TableCell>
                <TableCell
                  onClick={() => router.push(`/editor/${project.id}`)}
                  className="hidden md:table-cell cursor-pointer"
                >
                  {formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true })}
                </TableCell>
                <TableCell className="flex items-center justify-end">
                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button size="icon" variant="ghost">
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      <DropdownMenuItem onClick={() => onCopy(project.id)}>
                        <CopyIcon className="size-4 mr-2" /> Make a copy
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setSelectedHistoryProjectId(project.id)}>
                        <History className="size-4 mr-2" /> Version History
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-red-500" onClick={() => onDelete(project.id)}>
                        <Trash className="size-4 mr-2" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {hasNextPage && (
        <div className="w-full flex items-center justify-center pt-4">
          <Button variant="ghost" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
            Load more
          </Button>
        </div>
      )}
    </div>
  );
};
