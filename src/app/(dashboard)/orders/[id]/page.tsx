"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { 
  FileText, 
  Sparkles, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  UserCheck, 
  Loader, 
  MessageSquare, 
  Send, 
  ShieldAlert, 
  Check, 
  RefreshCw 
} from "lucide-react";

import { useGetOrder } from "@/features/orders/api/use-get-order";
import { useClaimOrder } from "@/features/orders/api/use-claim-order";
import { useDeliverOrder } from "@/features/orders/api/use-deliver-order";
import { useCreateComment } from "@/features/orders/api/use-create-comment";
import { useCreateRevision } from "@/features/orders/api/use-create-revision";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

export default function OrderDetailsPage() {
  const params = useParams();
  const orderId = params.id as string;

  const { data: orderData, isLoading, isError } = useGetOrder(orderId);
  const claimOrderMutation = useClaimOrder();
  const deliverOrderMutation = useDeliverOrder();
  const createCommentMutation = useCreateComment();
  const createRevisionMutation = useCreateRevision();

  const [commentText, setCommentText] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [revisionNotes, setRevisionNotes] = useState("");
  const [showDeliverForm, setShowDeliverForm] = useState(false);
  const [showRevisionForm, setShowRevisionForm] = useState(false);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] space-y-4">
        <Loader className="size-8 animate-spin text-blue-600" />
        <p className="text-sm text-muted-foreground font-medium">Loading project order workspace...</p>
      </div>
    );
  }

  if (isError || !orderData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] space-y-4 text-center p-6">
        <AlertCircle className="size-10 text-red-500" />
        <h3 className="text-lg font-bold text-slate-900">Order Not Found</h3>
        <p className="text-xs text-muted-foreground max-w-sm">
          This order does not exist or you do not have permission to view it.
        </p>
        <Link href="/orders">
          <Button size="sm" variant="outline">Back to Orders</Button>
        </Link>
      </div>
    );
  }

  const { project, customer, assignment, revisions, comments: orderComments } = orderData;

  const onClaim = () => {
    claimOrderMutation.mutate({ id: orderId });
  };

  const onDeliver = () => {
    deliverOrderMutation.mutate(
      { id: orderId, json: { notes: deliveryNotes } },
      { onSuccess: () => { setShowDeliverForm(false); setDeliveryNotes(""); } }
    );
  };

  const onAddComment = () => {
    if (!commentText.trim()) return;
    createCommentMutation.mutate(
      { id: orderId, json: { content: commentText, projectId: project?.id } },
      { onSuccess: () => setCommentText("") }
    );
  };

  const onRequestRevision = () => {
    if (!revisionNotes.trim()) return;
    createRevisionMutation.mutate(
      { id: orderId, json: { revisionNotes } },
      { onSuccess: () => { setShowRevisionForm(false); setRevisionNotes(""); } }
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SUBMITTED":
        return <Badge className="bg-amber-100 text-amber-800 border-amber-200 font-semibold text-xs">Submitted (Waiting for Designer)</Badge>;
      case "ASSIGNED":
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200 font-semibold text-xs">Assigned — Designer Working</Badge>;
      case "IN_REVISION":
        return <Badge className="bg-purple-100 text-purple-800 border-purple-200 font-semibold text-xs">In Revision</Badge>;
      case "DELIVERED":
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 font-semibold text-xs">Delivered for Review</Badge>;
      default:
        return <Badge variant="outline" className="text-xs">{status}</Badge>;
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
        <div>
          <div className="flex items-center gap-x-3 mb-2">
            <span className="font-mono font-bold text-xs text-blue-600 bg-blue-50 px-2.5 py-1 rounded border border-blue-100">
              {orderData.orderNumber}
            </span>
            {getStatusBadge(orderData.status)}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {project?.name || "Synthesized AI Layout Project"}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Submitted {orderData.createdAt ? formatDistanceToNow(new Date(orderData.createdAt), { addSuffix: true }) : "recently"}
            {customer && ` by ${customer.name} (${customer.email})`}
          </p>
        </div>

        <div className="flex items-center gap-x-2">
          {project && (
            <Link href={`/editor/${project.id}`}>
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs gap-x-1.5 shadow-sm">
                <FileText className="size-3.5" />
                Open Live Canvas Editor
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 columns: Instructions, Actions & Discussion */}
        <div className="lg:col-span-2 space-y-6">
          {/* Action Banners */}
          {orderData.status === "SUBMITTED" && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 space-y-4 shadow-sm">
              <div className="flex items-start gap-x-3">
                <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-sm">
                  <UserCheck className="size-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900">Open Designer Assignment</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    This order is ready for a professional designer to claim. Claiming locks the assignment to your queue and notifies the client.
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                onClick={onClaim}
                disabled={claimOrderMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs gap-x-1.5 shadow-sm"
              >
                {claimOrderMutation.isPending ? "Claiming..." : "Claim This Project Now"}
                <ArrowRight className="size-3.5" />
              </Button>
            </div>
          )}

          {(orderData.status === "ASSIGNED" || orderData.status === "IN_REVISION") && (
            <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-4 shadow-md">
              <div className="flex items-start justify-between gap-x-4">
                <div className="space-y-1">
                  <h3 className="text-base font-bold">Designer Delivery Checkpoint</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Once you have refined the layout in the visual canvas editor, upload your final delivery notes to mark the project ready for client review.
                  </p>
                </div>
                {!showDeliverForm && (
                  <Button
                    size="sm"
                    onClick={() => setShowDeliverForm(true)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs gap-x-1.5 shrink-0"
                  >
                    <Check className="size-3.5" />
                    Deliver Polish
                  </Button>
                )}
              </div>

              {showDeliverForm && (
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <Textarea
                    rows={3}
                    placeholder="Describe specific improvements made (e.g. Adjusted hero typography spacing, aligned CTA buttons across mobile breakpoints, verified contrast ratios...)"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    className="bg-slate-800 border-slate-700 text-white text-xs resize-none"
                  />
                  <div className="flex items-center gap-x-2">
                    <Button
                      size="sm"
                      onClick={onDeliver}
                      disabled={deliverOrderMutation.isPending || !deliveryNotes.trim()}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs gap-x-1.5"
                    >
                      {deliverOrderMutation.isPending ? "Delivering..." : "Confirm & Send to Client"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowDeliverForm(false)}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {orderData.status === "DELIVERED" && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 space-y-4 shadow-sm">
              <div className="flex items-start justify-between gap-x-4">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-emerald-950">Delivery Ready for Review</h3>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    The designer has finalized their refinements on your canvas. Open the live canvas to review changes, request an open revision, or approve the final delivery.
                  </p>
                </div>
                {!showRevisionForm && (
                  <Button
                    size="sm"
                    onClick={() => setShowRevisionForm(true)}
                    variant="outline"
                    className="border-emerald-300 text-emerald-900 font-semibold text-xs gap-x-1.5 shrink-0 bg-white hover:bg-emerald-100/50"
                  >
                    <RefreshCw className="size-3.5" />
                    Request Revision
                  </Button>
                )}
              </div>

              {showRevisionForm && (
                <div className="pt-3 border-t border-emerald-200 space-y-3">
                  <Textarea
                    rows={3}
                    placeholder="Specify what needs adjustments (e.g. Please make the subheadline slightly larger and change the footer background to #0F172A...)"
                    value={revisionNotes}
                    onChange={(e) => setRevisionNotes(e.target.value)}
                    className="bg-white border-emerald-300 text-xs resize-none"
                  />
                  <div className="flex items-center gap-x-2">
                    <Button
                      size="sm"
                      onClick={onRequestRevision}
                      disabled={createRevisionMutation.isPending || !revisionNotes.trim()}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs gap-x-1.5"
                    >
                      {createRevisionMutation.isPending ? "Submitting Revision..." : "Submit Revision Request"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowRevisionForm(false)}
                      className="text-xs text-emerald-800"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Client Custom Instructions Card */}
          <div className="bg-card border rounded-xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-x-2">
              <Sparkles className="size-4 text-blue-600" />
              Client Custom Instructions
            </h3>
            <div className="bg-slate-50 border rounded-lg p-4 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
              {orderData.customInstructions ? (
                orderData.customInstructions
              ) : (
                <span className="text-muted-foreground italic">No custom instructions provided at submission. Follow standard design best practices.</span>
              )}
            </div>
          </div>

          {/* Threaded Discussion / Annotations */}
          <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-x-2 border-b pb-3">
              <MessageSquare className="size-4 text-blue-600" />
              Project Discussion & Canvas Notes
            </h3>

            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {!orderComments || orderComments.length === 0 ? (
                <div className="text-center py-8 text-xs text-muted-foreground italic">
                  No discussion messages yet. Type below to communicate with the designer or client.
                </div>
              ) : (
                orderComments.map((comment: any) => (
                  <div
                    key={comment.id}
                    className="p-3 bg-slate-50 border rounded-xl space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-x-2">
                      <div className="flex items-center gap-x-1.5 font-bold text-slate-900">
                        <span>{comment.authorName || "User"}</span>
                        {comment.authorRole === "DESIGNER" && (
                          <Badge className="bg-blue-600 text-white text-[9px] px-1.5 py-0 h-4">Designer</Badge>
                        )}
                        {comment.authorRole === "ADMIN" && (
                          <Badge className="bg-purple-600 text-white text-[9px] px-1.5 py-0 h-4">Admin</Badge>
                        )}
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {comment.createdAt ? formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true }) : "just now"}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{comment.content}</p>
                  </div>
                ))
              )}
            </div>

            <div className="flex gap-x-2 pt-2 border-t">
              <Input
                placeholder="Write a message or note for the team..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && onAddComment()}
                className="text-xs"
              />
              <Button
                size="sm"
                onClick={onAddComment}
                disabled={createCommentMutation.isPending || !commentText.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4"
              >
                <Send className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Right 1 column: Assignment Details & Revision History */}
        <div className="space-y-6">
          <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b pb-3">Assignment Overview</h3>
            
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Order Status</span>
                {getStatusBadge(orderData.status)}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Service Credits</span>
                <span className="font-bold text-slate-900">{orderData.creditsCharged} Credits</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Assigned Designer</span>
                <span className="font-semibold text-slate-800">
                  {assignment?.designer?.name || "Unassigned"}
                </span>
              </div>
              {assignment?.assignedAt && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Claimed</span>
                  <span className="text-slate-700">
                    {formatDistanceToNow(new Date(assignment.assignedAt), { addSuffix: true })}
                  </span>
                </div>
              )}
              {assignment?.deliveredAt && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Delivered</span>
                  <span className="text-emerald-700 font-semibold">
                    {formatDistanceToNow(new Date(assignment.deliveredAt), { addSuffix: true })}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Revisions History */}
          <div className="bg-card border rounded-xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900 border-b pb-3 flex items-center justify-between">
              <span>Revisions Log</span>
              <Badge variant="outline" className="text-[10px]">
                {revisions?.length || 0} Total
              </Badge>
            </h3>

            {!revisions || revisions.length === 0 ? (
              <p className="text-xs text-muted-foreground italic py-2">
                No revisions requested on this order.
              </p>
            ) : (
              <div className="space-y-3">
                {revisions.map((rev: any, i: number) => (
                  <div key={rev.id || i} className="p-3 bg-purple-50/60 border border-purple-100 rounded-lg space-y-1 text-xs">
                    <div className="flex items-center justify-between text-purple-900 font-semibold">
                      <span>Revision #{revisions.length - i}</span>
                      <Badge className="bg-purple-200 text-purple-900 text-[9px]">{rev.status}</Badge>
                    </div>
                    <p className="text-slate-700 leading-relaxed mt-1">{rev.revisionNotes}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
