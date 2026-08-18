import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Point } from "fabric";
import { 
  MessageSquare, 
  Send, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  Sparkles, 
  AlertCircle, 
  Check, 
  Layers,
  UserCheck
} from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { useGetProjectOrder } from "@/features/orders/api/use-get-project-order";
import { useGetProjectComments } from "@/features/orders/api/use-get-project-comments";
import { useCreateProjectComment } from "@/features/orders/api/use-create-project-comment";
import { useResolveRevision } from "@/features/orders/api/use-resolve-revision";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

interface CommentsSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
  projectId?: string;
}

export const CommentsSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
  projectId = "",
}: CommentsSidebarProps) => {
  const [content, setContent] = useState("");
  const [isPinMode, setIsPinMode] = useState(false);
  const [pinTarget, setPinTarget] = useState<{ x: number; y: number; label?: string } | null>(null);

  const { data: orderData, isLoading: isLoadingOrder } = useGetProjectOrder(projectId);
  const { data: comments, isLoading: isLoadingComments } = useGetProjectComments(projectId);
  const createCommentMutation = useCreateProjectComment(projectId);
  const resolveRevisionMutation = useResolveRevision();

  const onClose = () => {
    onChangeActiveTool("select");
  };

  const onAddPinFromSelection = () => {
    const selected = editor?.selectedObjects?.[0];
    if (selected) {
      const x = Math.round(selected.left || 100);
      const y = Math.round(selected.top || 100);
      const label = `${selected.type || "Element"} at (${x}, ${y})`;
      setPinTarget({ x, y, label });
      setIsPinMode(true);
    } else {
      // Default center canvas coordinate if nothing selected
      const x = Math.round(editor?.canvas?.width ? editor.canvas.width / 2 : 400);
      const y = Math.round(editor?.canvas?.height ? editor.canvas.height / 2 : 300);
      setPinTarget({ x, y, label: `Canvas Center (${x}, ${y})` });
      setIsPinMode(true);
    }
  };

  const onSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || createCommentMutation.isPending) return;

    const canvasTargetStr = pinTarget ? JSON.stringify(pinTarget) : undefined;

    createCommentMutation.mutate(
      {
        content: content.trim(),
        canvasTarget: canvasTargetStr,
        orderId: orderData?.id,
      },
      {
        onSuccess: () => {
          setContent("");
          setPinTarget(null);
          setIsPinMode(false);
        },
      }
    );
  };

  const onJumpToPin = (targetStr: string | null) => {
    if (!targetStr || !editor?.canvas) return;
    try {
      const target = JSON.parse(targetStr);
      if (typeof target.x === "number" && typeof target.y === "number") {
        // Pan and highlight on canvas
        editor.canvas.absolutePan(new Point(target.x - 200, target.y - 200));
        editor.canvas.requestRenderAll();
      }
    } catch (e) {
      console.error("Invalid canvasTarget JSON", e);
    }
  };

  const onResolveRevision = (revisionId: string) => {
    if (!orderData?.id) return;
    resolveRevisionMutation.mutate({ orderId: orderData.id, revisionId });
  };

  const commentList = comments || [];
  const revisionsList = orderData?.revisions || [];

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "comments" ? "visible" : "hidden"
      )}
    >
      <ToolSidebarHeader
        title="Canvas Annotations & Revisions"
        description="Threaded feedback anchored to coordinates & workflow revision tracking"
      />

      <ScrollArea className="flex-1 p-4 space-y-6">
        {/* Active Order / Assignment Status Banner */}
        {orderData ? (
          <div className="bg-slate-900 text-white p-3.5 rounded-xl space-y-2 mb-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] bg-slate-800 text-blue-400 px-2 py-0.5 rounded border border-slate-700">
                {orderData.orderNumber}
              </span>
              <Badge className="bg-blue-600 text-white text-[10px] h-5">{orderData.status}</Badge>
            </div>
            <div className="text-xs flex items-center justify-between text-slate-300">
              <span>Designer:</span>
              <span className="font-semibold text-white">
                {orderData.assignment?.designer?.name || "Unassigned / Open Queue"}
              </span>
            </div>
          </div>
        ) : (
          <div className="bg-slate-50 border rounded-xl p-3 text-xs text-muted-foreground mb-4">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700 mb-1">
              <Sparkles className="size-3.5 text-blue-600" />
              <span>Independent Canvas Mode</span>
            </div>
            <span>No formal Pro Designer order submitted yet. You can still drop pin annotations across your team!</span>
          </div>
        )}

        {/* Revisions Section (if any exist) */}
        {revisionsList.length > 0 && (
          <div className="space-y-2 mb-6">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Layers className="size-3.5 text-purple-600" />
                Workflow Revisions ({revisionsList.length})
              </span>
            </h4>
            <div className="space-y-2">
              {revisionsList.map((rev: any, index: number) => (
                <div
                  key={rev.id || index}
                  className={cn(
                    "p-2.5 rounded-lg border text-xs space-y-1.5",
                    rev.status === "OPEN"
                      ? "bg-purple-50/80 border-purple-200 text-purple-950"
                      : "bg-gray-50 border-gray-200 text-gray-600 opacity-75"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">Revision #{revisionsList.length - index}</span>
                    {rev.status === "OPEN" ? (
                      <Button
                        size="sm"
                        onClick={() => onResolveRevision(rev.id)}
                        disabled={resolveRevisionMutation.isPending}
                        className="h-6 px-2 bg-purple-600 hover:bg-purple-700 text-white text-[10px] gap-1"
                      >
                        <Check className="size-3" />
                        Resolve
                      </Button>
                    ) : (
                      <Badge variant="outline" className="text-[10px] bg-white text-emerald-700 border-emerald-300">
                        Resolved
                      </Badge>
                    )}
                  </div>
                  <p className="leading-relaxed">{rev.revisionNotes}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Threaded Canvas Annotations */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <MessageSquare className="size-3.5 text-blue-600" />
            Threaded Annotations ({commentList.length})
          </h4>

          {isLoadingComments ? (
            <div className="text-center py-6 text-xs text-muted-foreground">Loading annotations...</div>
          ) : commentList.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground bg-slate-50 border rounded-xl p-4 italic">
              No canvas annotations dropped yet. Select an element or coordinate to pin feedback!
            </div>
          ) : (
            <div className="space-y-3">
              {commentList.map((comment: any) => {
                let parsedTarget = null;
                if (comment.canvasTarget) {
                  try {
                    parsedTarget = JSON.parse(comment.canvasTarget);
                  } catch (e) {}
                }

                return (
                  <div
                    key={comment.id}
                    className="p-3 bg-slate-50 border rounded-xl space-y-1.5 text-xs hover:border-slate-300 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900 truncate">
                        <span>{comment.authorName || "User"}</span>
                        {comment.authorRole === "DESIGNER" && (
                          <Badge className="bg-blue-600 text-white text-[9px] px-1 py-0 h-4">Designer</Badge>
                        )}
                        {comment.authorRole === "ADMIN" && (
                          <Badge className="bg-purple-600 text-white text-[9px] px-1 py-0 h-4">Admin</Badge>
                        )}
                      </div>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {comment.createdAt ? formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true }) : "now"}
                      </span>
                    </div>

                    <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{comment.content}</p>

                    {parsedTarget && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => onJumpToPin(comment.canvasTarget)}
                          className="inline-flex items-center gap-1 bg-blue-100 hover:bg-blue-200 text-blue-800 font-semibold text-[10px] px-2 py-1 rounded border border-blue-200 transition"
                        >
                          <MapPin className="size-3 text-blue-600" />
                          <span>{parsedTarget.label || `Target anchor at (${parsedTarget.x}, ${parsedTarget.y})`}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Footer Form */}
      <div className="p-4 border-t bg-white space-y-2">
        {isPinMode && pinTarget && (
          <div className="flex items-center justify-between bg-blue-50 border border-blue-200 px-2.5 py-1.5 rounded-lg text-xs text-blue-900">
            <div className="flex items-center gap-1.5 truncate">
              <MapPin className="size-3.5 text-blue-600 shrink-0" />
              <span className="truncate font-semibold">{pinTarget.label}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setPinTarget(null);
                setIsPinMode(false);
              }}
              className="text-blue-600 hover:text-blue-800 text-[11px] font-bold ml-2"
            >
              Clear
            </button>
          </div>
        )}

        <div className="flex items-center justify-between">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onAddPinFromSelection}
            className="text-[11px] h-7 gap-1 px-2.5 border-blue-200 text-blue-700 bg-blue-50/50 hover:bg-blue-100"
          >
            <MapPin className="size-3 text-blue-600" />
            {isPinMode ? "Re-anchor Target" : "Attach Canvas Target Pin"}
          </Button>
        </div>

        <form onSubmit={onSubmitComment} className="flex gap-2">
          <Textarea
            disabled={createCommentMutation.isPending}
            placeholder="Type your feedback or revision annotation..."
            rows={2}
            className="resize-none text-xs flex-1"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <Button
            disabled={createCommentMutation.isPending || !content.trim()}
            type="submit"
            size="icon"
            className="h-auto bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Send className="size-3.5" />
          </Button>
        </form>
      </div>

      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
