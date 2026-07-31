"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader, TriangleAlert } from "lucide-react";

import { useGetProject } from "@/features/projects/api/use-get-project";
import { Editor } from "@/features/editor/components/editor";
import { AIContextPanel } from "@/features/editor/components/ai-context-panel";
import { Button } from "@/components/ui/button";
import { ErrorBoundary } from "@/components/error-boundary";
import { DesignBriefDTO } from "@/features/wizard/types";

interface EditorProjectIdPageProps {
  params: {
    projectId: string;
  };
}

const EditorProjectIdPage = ({ params }: EditorProjectIdPageProps) => {
  const searchParams = useSearchParams();
  const briefId = searchParams.get("briefId");
  const isFirstVisit = searchParams.get("firstVisit") === "true";

  const { data, isLoading, isError } = useGetProject(params.projectId);

  const [brief, setBrief] = useState<DesignBriefDTO | null>(null);
  const [isBriefLoading, setIsBriefLoading] = useState(!!briefId);

  // Fetch DesignBrief if briefId is present
  useEffect(() => {
    if (!briefId) return;

    setIsBriefLoading(true);
    fetch(`/api/wizard/briefs/${briefId}`)
      .then((res) => res.json())
      .then(({ data: briefData }) => {
        if (briefData) setBrief(briefData as DesignBriefDTO);
      })
      .catch((err) => console.error("Failed to load design brief:", err))
      .finally(() => setIsBriefLoading(false));
  }, [briefId]);

  if (isLoading || isBriefLoading || !data) {
    return (
      <div className="h-full flex flex-col items-center justify-center">
        <Loader className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="h-full flex flex-col gap-y-5 items-center justify-center">
        <TriangleAlert className="size-6 text-muted-foreground" />
        <p className="text-muted-foreground text-sm">Failed to fetch project</p>
        <Button asChild variant="secondary">
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="h-full w-full flex overflow-hidden" suppressHydrationWarning>
        {/* Main canvas editor fills full space with zero distraction */}
        <div className="flex-1 min-w-0 overflow-hidden">
          <Editor
            initialData={data}
            brief={brief}
          />
        </div>
      </div>
    </ErrorBoundary>
  );
};

export default EditorProjectIdPage;
