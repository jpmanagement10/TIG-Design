"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { 
  Sparkles, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  UserCheck, 
  Loader, 
  Layers, 
  Briefcase 
} from "lucide-react";

import { useGetOrders } from "@/features/orders/api/use-get-orders";
import { useClaimOrder } from "@/features/orders/api/use-claim-order";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { useConfirm } from "@/hooks/use-confirm";

export default function DesignerPortalPage() {
  const { data: orders, isLoading, isError } = useGetOrders();
  const claimOrderMutation = useClaimOrder();
  const [ConfirmDialog, confirm] = useConfirm(
    "Claim This Project?",
    "You will be assigned as the professional designer for this client order. This will lock the order to your queue."
  );

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader className="size-8 animate-spin text-blue-600" />
        <p className="text-sm text-muted-foreground font-medium">Loading Designer Portal Queue...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4 text-center p-6">
        <AlertCircle className="size-10 text-red-500" />
        <h3 className="text-lg font-bold text-slate-900">Failed to load designer portal</h3>
        <p className="text-xs text-muted-foreground max-w-sm">
          Something went wrong fetching orders. Ensure your account has designer or admin privileges.
        </p>
      </div>
    );
  }

  const orderList = orders || [];
  const claimableOrders = orderList.filter((o: any) => o.status === "SUBMITTED");
  const activeOrders = orderList.filter((o: any) => o.status === "ASSIGNED" || o.status === "IN_REVISION");
  const completedOrders = orderList.filter((o: any) => o.status === "DELIVERED");

  const onClaim = async (id: string) => {
    const ok = await confirm();
    if (ok) {
      claimOrderMutation.mutate({ id });
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-10">
      {/* Portal Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
        <div>
          <div className="flex items-center gap-x-2 text-blue-600 font-bold text-xs uppercase tracking-wider mb-1">
            <Briefcase className="size-4" />
            <span>Professional Designer Workspace</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Designer Portal Command Center
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Claim open AI design refinement orders, polish layouts in the visual canvas, and deliver completed assets.
          </p>
        </div>

        <div className="flex items-center gap-x-3">
          <div className="bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 text-center">
            <span className="block text-[11px] font-semibold text-blue-600 uppercase">Open Pool</span>
            <span className="text-lg font-bold text-blue-900">{claimableOrders.length}</span>
          </div>
          <div className="bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 text-center">
            <span className="block text-[11px] font-semibold text-amber-600 uppercase">In Progress</span>
            <span className="text-lg font-bold text-amber-900">{activeOrders.length}</span>
          </div>
          <div className="bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2 text-center">
            <span className="block text-[11px] font-semibold text-emerald-600 uppercase">Delivered</span>
            <span className="text-lg font-bold text-emerald-900">{completedOrders.length}</span>
          </div>
        </div>
      </div>

      {/* Section 1: Open Orders Available to Claim */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-x-2">
            <Sparkles className="size-5 text-blue-600" />
            Available to Claim ({claimableOrders.length})
          </h2>
        </div>

        {claimableOrders.length === 0 ? (
          <div className="bg-slate-50 border rounded-xl p-8 text-center text-xs text-muted-foreground italic">
            No unassigned client orders right now. Check back soon for new AI refinement requests!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {claimableOrders.map((order: any) => (
              <div key={order.id} className="bg-card border rounded-xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-blue-600 bg-blue-50 px-2.5 py-1 rounded border border-blue-100">
                      {order.orderNumber}
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center gap-x-1">
                      <Clock className="size-3" />
                      {order.createdAt ? formatDistanceToNow(new Date(order.createdAt), { addSuffix: true }) : "recently"}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {order.projectName || "Synthesized Marketing Layout"}
                  </h3>
                  {order.customerName && (
                    <p className="text-xs text-muted-foreground">
                      Client: <span className="font-medium text-slate-700">{order.customerName}</span>
                    </p>
                  )}

                  {order.customInstructions && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 line-clamp-2 italic">
                      &quot;{order.customInstructions}&quot;
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t flex items-center justify-between gap-x-2">
                  <Link href={`/orders/${order.id}`}>
                    <Button variant="outline" size="sm" className="text-xs">
                      Inspect Details
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    onClick={() => onClaim(order.id)}
                    disabled={claimOrderMutation.isPending}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs gap-x-1 shadow-sm"
                  >
                    <UserCheck className="size-3.5" />
                    Claim Project
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 2: Active Working Queue */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-x-2">
            <Layers className="size-5 text-amber-600" />
            Active Working Queue ({activeOrders.length})
          </h2>
        </div>

        {activeOrders.length === 0 ? (
          <div className="bg-slate-50 border rounded-xl p-8 text-center text-xs text-muted-foreground italic">
            You currently have no active assignments. Claim a project from the open pool above!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeOrders.map((order: any) => (
              <div key={order.id} className="bg-card border-2 border-amber-200/80 rounded-xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded border border-amber-200">
                      {order.orderNumber}
                    </span>
                    <Badge className={order.status === "IN_REVISION" ? "bg-purple-100 text-purple-800" : "bg-amber-100 text-amber-800"}>
                      {order.status === "IN_REVISION" ? "Revision Requested" : "Assigned"}
                    </Badge>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {order.projectName || "Synthesized Marketing Layout"}
                  </h3>
                  {order.customerName && (
                    <p className="text-xs text-muted-foreground">
                      Client: <span className="font-medium text-slate-700">{order.customerName}</span>
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t flex items-center justify-between gap-x-2">
                  <Link href={`/editor/${order.projectId}`}>
                    <Button variant="outline" size="sm" className="text-xs font-semibold gap-x-1.5 border-amber-300 text-amber-900 bg-amber-50/50">
                      Open Live Canvas
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </Link>
                  <Link href={`/orders/${order.id}`}>
                    <Button size="sm" className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs gap-x-1 shadow-sm">
                      Deliver / Discussion
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 3: Completed Deliveries */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-x-2">
            <CheckCircle2 className="size-5 text-emerald-600" />
            Completed Deliveries ({completedOrders.length})
          </h2>
        </div>

        {completedOrders.length === 0 ? (
          <div className="bg-slate-50 border rounded-xl p-8 text-center text-xs text-muted-foreground italic">
            No completed deliveries yet. Projects marked as delivered will appear here.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {completedOrders.map((order: any) => (
              <div key={order.id} className="bg-card border-2 border-emerald-200/80 rounded-xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                      {order.orderNumber}
                    </span>
                    <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">
                      Delivered
                    </Badge>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {order.projectName || "Synthesized Marketing Layout"}
                  </h3>
                  {order.customerName && (
                    <p className="text-xs text-muted-foreground">
                      Client: <span className="font-medium text-slate-700">{order.customerName}</span>
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t flex items-center justify-between gap-x-2">
                  <Link href={`/editor/${order.projectId}`}>
                    <Button variant="outline" size="sm" className="text-xs font-semibold gap-x-1.5 border-emerald-300 text-emerald-900 bg-emerald-50/50">
                      Inspect Canvas
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </Link>
                  <Link href={`/orders/${order.id}`}>
                    <Button size="sm" className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs gap-x-1 shadow-sm">
                      View Order Log
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog />
    </div>
  );
}
