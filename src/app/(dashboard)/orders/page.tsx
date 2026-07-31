"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { 
  FileText, 
  Sparkles, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  UserCheck, 
  Loader 
} from "lucide-react";

import { useGetOrders } from "@/features/orders/api/use-get-orders";
import { useClaimOrder } from "@/features/orders/api/use-claim-order";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function OrdersPage() {
  const { data: orders, isLoading, isError } = useGetOrders();
  const claimOrderMutation = useClaimOrder();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader className="size-8 animate-spin text-blue-600" />
        <p className="text-sm text-muted-foreground font-medium">Loading orders & design requests...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4 text-center p-6">
        <AlertCircle className="size-10 text-red-500" />
        <h3 className="text-lg font-bold text-slate-900">Failed to load orders</h3>
        <p className="text-xs text-muted-foreground max-w-sm">
          Something went wrong fetching the order queue. Please check your network connection or reload.
        </p>
      </div>
    );
  }

  const orderList = orders || [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SUBMITTED":
        return <Badge className="bg-amber-100 text-amber-800 border-amber-200 font-semibold text-[11px]">Submitted (Pending Claim)</Badge>;
      case "ASSIGNED":
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200 font-semibold text-[11px]">Designer Working</Badge>;
      case "IN_REVISION":
        return <Badge className="bg-purple-100 text-purple-800 border-purple-200 font-semibold text-[11px]">In Revision</Badge>;
      case "DELIVERED":
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 font-semibold text-[11px]">Delivered & Ready</Badge>;
      default:
        return <Badge variant="outline" className="text-[11px]">{status}</Badge>;
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Professional Design Orders & Queue
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track AI-generated layout refinements, claim open client projects, and manage revisions.
          </p>
        </div>
        <Link href="/">
          <Button variant="outline" size="sm" className="text-xs font-semibold">
            + New AI Project
          </Button>
        </Link>
      </div>

      {orderList.length === 0 ? (
        <div className="bg-card border rounded-2xl p-12 text-center space-y-4 max-w-lg mx-auto">
          <div className="size-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <Sparkles className="size-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No Orders in Queue</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            You haven&apos;t submitted any projects for professional designer refinement yet. Generate AI concepts in the wizard and click &quot;Hire Pro Polish&quot; when you need expert touch-ups.
          </p>
          <div className="pt-2">
            <Link href="/">
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs gap-x-1.5 shadow-sm">
                Explore AI Requirement Wizard
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-4">
          {orderList.map((order: any) => {
            return (
              <div
                key={order.id}
                className="bg-card border rounded-xl p-5 shadow-sm hover:shadow-md transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex items-center gap-x-3 flex-wrap">
                    <span className="font-mono font-bold text-xs text-blue-600 bg-blue-50 px-2.5 py-1 rounded border border-blue-100">
                      {order.orderNumber}
                    </span>
                    {getStatusBadge(order.status)}
                    <span className="text-xs text-muted-foreground flex items-center gap-x-1">
                      <Clock className="size-3.5" />
                      {order.createdAt ? formatDistanceToNow(new Date(order.createdAt), { addSuffix: true }) : "recently"}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 truncate">
                      {order.projectName || "Synthesized Marketing Layout"}
                    </h3>
                    {order.customerName && (
                      <p className="text-xs text-muted-foreground">
                        Client: <span className="font-medium text-slate-700">{order.customerName}</span> ({order.customerEmail})
                      </p>
                    )}
                  </div>

                  {order.customInstructions && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 line-clamp-2 italic">
                      &quot;{order.customInstructions}&quot;
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-x-2 shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0">
                  <Link href={`/editor/${order.projectId}`}>
                    <Button variant="outline" size="sm" className="text-xs gap-x-1.5">
                      <FileText className="size-3.5" />
                      View Canvas
                    </Button>
                  </Link>
                  <Link href={`/orders/${order.id}`}>
                    <Button size="sm" className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs gap-x-1.5 shadow-sm">
                      Open Workspace
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
