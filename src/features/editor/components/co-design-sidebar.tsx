import { useState } from "react";
import { BotMessageSquare, Check, Sparkles, X, RefreshCw } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { useCoDesignChat } from "@/features/ai/api/use-co-design-chat";
import { useApplySuggestion } from "@/features/ai/api/use-apply-suggestion";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

interface CoDesignSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
  projectId?: string;
  pageId?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  suggestion?: any;
}

export const CoDesignSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
  projectId = "default-project",
  pageId = "default-page",
}: CoDesignSidebarProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Hi! I'm your AI Partner. Ask me for design feedback or tell me how you'd like to adjust the layout, copy, or styling.",
    },
  ]);
  const [input, setInput] = useState("");

  const chatMutation = useCoDesignChat();
  const applyMutation = useApplySuggestion();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || chatMutation.isPending) return;

    const userMsg = input.trim();
    setInput("");
    const newHistory = [...messages, { role: "user" as const, content: userMsg }];
    setMessages(newHistory);

    const selectedNode = editor?.selectedObjects?.[0];
    const selectedNodeId = selectedNode ? (selectedNode as any).id || null : null;

    chatMutation.mutate(
      {
        projectId,
        pageId,
        selectedNodeId,
        userMessage: userMsg,
        conversationHistory: messages.map((m) => ({ role: m.role, content: m.content })),
      },
      {
        onSuccess: (res) => {
          if (res.data) {
            setMessages((prev) => [
              ...prev,
              {
                role: "assistant",
                content: res.data.replyText,
                suggestion: res.data.suggestion,
              },
            ]);
          }
        },
      }
    );
  };

  const handleApplySuggestion = (suggestion: any, status: "ACCEPTED" | "REJECTED" | "MODIFIED", promptUsed: string) => {
    applyMutation.mutate(
      {
        projectId,
        pageId,
        suggestion,
        promptUsed,
        acceptanceStatus: status,
      },
      {
        onSuccess: () => {
          // If accepted, update local messages or notify
        },
      }
    );
  };

  const onClose = () => {
    onChangeActiveTool("select");
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "co-design" ? "visible" : "hidden"
      )}
    >
      <ToolSidebarHeader
        title="AI Co-Design Partner"
        description="Collaborate in real-time with your AI Design Architect"
      />
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4 pb-4">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={cn(
                "p-3 rounded-lg text-sm space-y-2",
                msg.role === "user"
                  ? "bg-blue-600 text-white ml-6"
                  : "bg-gray-100 text-gray-800 mr-6 border"
              )}
            >
              <div className="flex items-center gap-1.5 font-semibold text-xs opacity-80">
                {msg.role === "assistant" && <BotMessageSquare className="w-3.5 h-3.5 text-blue-600" />}
                {msg.role === "user" ? "You" : "AI Partner"}
              </div>
              <p className="whitespace-pre-wrap">{msg.content}</p>

              {msg.suggestion && (
                <div className="mt-3 p-3 bg-white rounded border border-blue-200 text-gray-900 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="bg-blue-50 text-blue-700 font-mono text-[10px]">
                      {msg.suggestion.actionType}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground font-medium">Suggestion Ready</span>
                  </div>
                  <p className="text-xs text-gray-600">{msg.suggestion.explanation}</p>
                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="default"
                      className="h-7 text-xs bg-green-600 hover:bg-green-700 flex-1"
                      disabled={applyMutation.isPending}
                      onClick={() =>
                        handleApplySuggestion(msg.suggestion, "ACCEPTED", messages[index - 1]?.content || "Co-design prompt")
                      }
                    >
                      <Check className="w-3 h-3 mr-1" /> Apply
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
                      disabled={applyMutation.isPending}
                      onClick={() =>
                        handleApplySuggestion(msg.suggestion, "REJECTED", messages[index - 1]?.content || "Co-design prompt")
                      }
                    >
                      <X className="w-3 h-3 mr-1" /> Reject
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {chatMutation.isPending && (
            <div className="p-3 bg-gray-50 rounded-lg border mr-6 flex items-center gap-2 text-sm text-gray-500">
              <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
              <span>AI Partner is thinking...</span>
            </div>
          )}
        </div>
      </ScrollArea>
      <div className="p-4 border-t bg-white">
        <form onSubmit={onSubmit} className="flex gap-2">
          <Textarea
            disabled={chatMutation.isPending}
            placeholder="Ask AI or request layout changes..."
            rows={2}
            className="resize-none text-xs"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <Button
            disabled={chatMutation.isPending || !input.trim()}
            type="submit"
            size="icon"
            className="h-auto bg-blue-600 hover:bg-blue-700"
          >
            <Sparkles className="w-4 h-4" />
          </Button>
        </form>
      </div>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
