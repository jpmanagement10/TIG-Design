"use client";

import Image from "next/image";
import { CheckCircle2, Sparkles, Zap, ShieldCheck } from "lucide-react";

import { useCheckout } from "@/features/subscriptions/api/use-checkout";
import { useSubscriptionModal } from "@/features/subscriptions/store/use-subscription-modal";

import {
  Dialog,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const SubscriptionModal = () => {
  const mutation = useCheckout();
  const { isOpen, onClose } = useSubscriptionModal();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader className="flex items-center space-y-3">
          <div className="p-3 rounded-2xl bg-blue-600/10 border border-blue-500/20 text-blue-500">
            <Sparkles className="size-8 animate-pulse" />
          </div>
          <Badge className="bg-blue-600 text-white font-extrabold px-3 py-1">
            PRO SPATIAL ARCHITECT
          </Badge>
          <DialogTitle className="text-center text-2xl font-extrabold">
            Unlock Full Spatial AI Power
          </DialogTitle>
          <DialogDescription className="text-center text-sm">
            Upgrade to Pro to remove limits, unlock Tier 1 AI models, and export 4K vector designs.
          </DialogDescription>
        </DialogHeader>

        {/* Pricing Pill */}
        <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between my-2">
          <div>
            <span className="text-2xl font-extrabold">$29</span>
            <span className="text-xs text-slate-400"> / month</span>
            <p className="text-[11px] text-emerald-400 font-semibold">Billed annually (Save 20%)</p>
          </div>
          <Badge variant="outline" className="text-amber-400 border-amber-400/30 gap-x-1">
            <Zap className="size-3 fill-amber-400" /> Unlimited AI Credits
          </Badge>
        </div>

        <Separator />

        <ul className="space-y-3 py-2">
          {[
            "Unlimited Spatial Canvases & Projects",
            "Tier 1 AI Gateway (Groq, NVIDIA NIM, Qwen QwQ)",
            "4K Ultra HD Multi-Resolution Vector Exports",
            "Live Co-Design & Yjs Multiplayer Sync",
            "React, Vue, Tailwind Live Code Handoff",
            "Priority Support & Zero Rate Limits",
          ].map((feat, i) => (
            <li key={i} className="flex items-center text-xs font-medium text-slate-700 dark:text-slate-200">
              <CheckCircle2 className="size-4 mr-2 text-emerald-500 shrink-0" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>

        <DialogFooter className="pt-2 mt-2">
          <Button
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold h-11 text-sm shadow-lg gap-x-2"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Connecting to Stripe..." : "Upgrade Now with Stripe →"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
