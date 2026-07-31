"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Sparkles, 
  Layout, 
  Smartphone, 
  Megaphone, 
  Presentation, 
  ArrowRight, 
  Loader, 
  Search,
  Filter
} from "lucide-react";

import { useGetCategories } from "@/features/categories/api/use-get-categories";
import { CategoryDomain } from "@/db/schema";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const DesignGrid = () => {
  const router = useRouter();
  const [selectedDomain, setSelectedDomain] = useState<CategoryDomain | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: categories, isLoading } = useGetCategories(
    selectedDomain === "ALL" ? undefined : selectedDomain
  );

  const filteredCategories = categories?.filter((cat) =>
    cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cat.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const onSelectCategory = (slug: string) => {
    router.push(`/wizard/${slug}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100 flex items-center gap-x-2">
            <Sparkles className="size-6 text-blue-600 fill-blue-600 animate-pulse" />
            AI Design Studio — Select Design Type
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Choose a professional design taxonomy to launch the adaptive AI requirement questionnaire.
          </p>
        </div>

        {/* Search & Domain Filter Tabs */}
        <div className="flex items-center gap-x-3">
          <div className="relative w-64">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search design types..."
              className="pl-9 h-9 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Domain Navigation Tabs */}
      <div className="flex items-center gap-x-2 overflow-x-auto pb-2 border-b">
        <Button
          variant={selectedDomain === "ALL" ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedDomain("ALL")}
          className="rounded-full text-xs font-medium px-4 h-8"
        >
          <Layout className="size-3.5 mr-1.5" />
          All Categories ({categories?.length || 0})
        </Button>
        <Button
          variant={selectedDomain === "WEB" ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedDomain("WEB")}
          className="rounded-full text-xs font-medium px-4 h-8"
        >
          <Smartphone className="size-3.5 mr-1.5" />
          Web & UI Layouts
        </Button>
        <Button
          variant={selectedDomain === "MARKETING" ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedDomain("MARKETING")}
          className="rounded-full text-xs font-medium px-4 h-8"
        >
          <Megaphone className="size-3.5 mr-1.5" />
          Marketing & Ads
        </Button>
      </div>

      {/* Category Grid */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center h-48 rounded-xl border border-dashed bg-slate-50/50 dark:bg-slate-900/50">
          <Loader className="size-8 text-blue-600 animate-spin mb-2" />
          <p className="text-xs text-muted-foreground">Loading professional design taxonomies...</p>
        </div>
      ) : filteredCategories?.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 rounded-xl border border-dashed bg-slate-50/50 dark:bg-slate-900/50 p-6 text-center">
          <Filter className="size-8 text-muted-foreground mb-2 opacity-50" />
          <h4 className="text-sm font-semibold">No design categories matched your search</h4>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            Try adjusting your search query or switching between Web & UI and Marketing tabs.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredCategories?.map((cat) => (
            <div
              key={cat.id}
              onClick={() => onSelectCategory(cat.slug)}
              className="group relative flex flex-col justify-between p-5 rounded-xl border bg-card hover:bg-accent/50 hover:shadow-lg hover:border-blue-500/50 transition-all duration-200 cursor-pointer overflow-hidden"
            >
              {/* Subtle top right badge */}
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 uppercase">
                  {cat.domain}
                </span>
                <span className="inline-flex items-center gap-x-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-full border border-amber-200/50 dark:border-amber-800/50">
                  <Sparkles className="size-3 fill-amber-500 text-amber-500" />
                  {cat.creditCostGen} credits
                </span>
              </div>

              {/* Title & Description */}
              <div className="space-y-1.5 mb-4">
                <h3 className="font-semibold text-base group-hover:text-blue-600 transition-colors line-clamp-1">
                  {cat.name}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {cat.description || "Start building this design with our intelligent AI requirement wizard."}
                </p>
              </div>

              {/* Footer info & action indicator */}
              <div className="flex items-center justify-between pt-3 border-t text-xs text-muted-foreground mt-auto">
                <span className="text-[11px]">
                  {cat.defaultWidth} × {cat.defaultHeight} px
                </span>
                <span className="inline-flex items-center font-medium text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity -translate-x-2 group-hover:translate-x-0 duration-200 text-xs">
                  Launch Wizard
                  <ArrowRight className="size-3.5 ml-1" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
