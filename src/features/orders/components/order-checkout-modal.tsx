"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, CheckCircle2, ShieldCheck, AlertCircle, ArrowRight } from "lucide-react";

import { useCreateOrder } from "@/features/orders/api/use-create-order";
import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface OrderCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectName?: string;
  aiGenerationId?: string;
}

export const OrderCheckoutModal = ({
  isOpen,
  onClose,
  projectId,
  projectName = "Current Design",
  aiGenerationId,
}: OrderCheckoutModalProps) => {
  const router = useRouter();
  const { shouldBlock, triggerPaywall } = usePaywall();
  const createOrderMutation = useCreateOrder();

  const [customInstructions, setCustomInstructions] = useState("");
  const cost = 15;

  const onSubmit = () => {
    if (shouldBlock) {
      triggerPaywall();
      return;
    }

    createOrderMutation.mutate(
      {
        projectId,
        aiGenerationId,
        customInstructions,
        creditsCharged: cost,
      },
      {
        onSuccess: (response: any) => {
          onClose();
          const orderId = response?.data?.id;
          if (orderId) {
            router.push(`/orders/${orderId}`);
          } else {
            router.push("/orders");
          }
        },
      }
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-6 bg-white rounded-xl">
        <DialogHeader>
          <div className="flex items-center gap-x-2 text-blue-600 mb-1">
            <Sparkles className="size-5 fill-blue-600" />
            <span className="text-xs font-bold uppercase tracking-wider">Professional Design Polish</span>
          </div>
          <DialogTitle className="text-xl font-bold text-slate-900">
            Submit Order for Expert Designer Review
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Our expert designers will take your AI generated layout ({projectName}), refine typography, perfect responsive alignment, and ensure brand adherence.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 my-2">
          <div className="bg-slate-50 border rounded-lg p-3 space-y-2 text-xs text-slate-700">
            <div className="flex items-center gap-x-2 font-medium">
              <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
              <span>Full pixel-perfect alignment & responsive spacing check</span>
            </div>
            <div className="flex items-center gap-x-2 font-medium">
              <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
              <span>Custom iconography & vector illustrations integration</span>
            </div>
            <div className="flex items-center gap-x-2 font-medium">
              <ShieldCheck className="size-4 text-emerald-600 shrink-0" />
              <span>24-48 hour turnaround with unlimited open revisions</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-800">
              Custom Instructions for Designer
            </label>
            <Textarea
              rows={3}
              placeholder="e.g. Please ensure our primary color is #1E293B and check that the hero section CTA button pops on mobile..."
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              className="text-xs resize-none"
            />
          </div>

          <div className="flex items-center justify-between p-3 bg-blue-50/60 border border-blue-100 rounded-lg">
            <div className="flex items-center gap-x-2">
              <AlertCircle className="size-4 text-blue-600" />
              <span className="text-xs font-medium text-slate-800">Service Cost</span>
            </div>
            <span className="text-sm font-bold text-blue-700">{cost} Credits</span>
          </div>
        </div>

        <DialogFooter className="flex items-center gap-2 sm:justify-between pt-2 border-t">
          <Button variant="ghost" size="sm" onClick={onClose} className="text-xs">
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={onSubmit}
            disabled={createOrderMutation.isPending}
            className="text-xs font-semibold gap-x-1.5 bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
          >
            {createOrderMutation.isPending ? "Submitting Order..." : "Submit to Designer"}
            <ArrowRight className="size-3.5" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
