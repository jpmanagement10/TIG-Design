"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";
import { CheckCircle2, Zap, ShieldCheck, Sparkles, ExternalLink, CreditCard, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSubscriptionModal } from "@/features/subscriptions/store/use-subscription-modal";
import { useBilling } from "@/features/subscriptions/api/use-billing";
import { useGetSubscription } from "@/features/subscriptions/api/use-get-subscription";

export default function BillingPage() {
  const { onOpen } = useSubscriptionModal();
  const session = useSession();
  const { data: subscription } = useGetSubscription();
  const billingMutation = useBilling();
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("annual");

  const isPro = !!subscription?.active;
  const availableCredits = session.data?.user?.creditBalance ?? 10;
  const totalCredits = isPro ? 500 : 100;
  const progressPct = Math.min(100, Math.max(0, (availableCredits / totalCredits) * 100));

  const plans = [
    {
      id: "starter",
      name: "Free Starter",
      price: "$0",
      period: "forever",
      description: "Essential spatial design features for solo builders.",
      isCurrent: !isPro,
      features: [
        "Up to 3 Active Canvases",
        "100 Monthly AI Generation Credits",
        "Standard Export (1x PNG/JPG)",
        "Community Discord Support",
      ],
      ctaText: !isPro ? "Current Plan" : "Downgrade",
      disabled: !isPro,
    },
    {
      id: "pro",
      name: "Pro Spatial Architect",
      price: billingCycle === "annual" ? "$29" : "$35",
      period: "/ month",
      description: "Unlocks full spatial AI engine, unlimited canvases, and 4K exports.",
      isCurrent: isPro,
      popular: true,
      features: [
        "Unlimited Spatial Canvases",
        "Unlimited Tier 1 AI Gateway Access",
        "4K Ultra HD Multi-Resolution Exports",
        "Live Co-Design & Yjs Multiplayer Sync",
        "React, Vue, Tailwind Live Code Handoff",
        "Priority Tier 1 API Model Routing",
      ],
      ctaText: isPro ? "Active Plan" : "Upgrade to Pro Architect",
      disabled: isPro,
    },
    {
      id: "enterprise",
      name: "Enterprise Agency",
      price: billingCycle === "annual" ? "$99" : "$120",
      period: "/ month",
      description: "Dedicated AI infrastructure, SLA support, and custom design tokens.",
      isCurrent: false,
      features: [
        "Everything in Pro Architect",
        "Dedicated Private Model Instances",
        "Custom Design Token Engine Sync",
        "SOC2 & WCAG 2.2 AA Compliance Audit",
        "24/7 Priority SLA Engineering Support",
      ],
      ctaText: "Contact Sales",
      disabled: false,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 p-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 p-8 rounded-2xl border border-blue-800/50 shadow-2xl text-white">
        <div className="space-y-2">
          <div className="flex items-center gap-x-2">
            <Badge className="bg-blue-500/20 text-blue-300 border-blue-400/30">
              <Sparkles className="size-3 mr-1" /> Active Plan: {isPro ? "Pro Architect" : "Free Starter"}
            </Badge>
            <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-400/30">
              <ShieldCheck className="size-3 mr-1" /> Unlimited Dev Access Active
            </Badge>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Subscriptions & Usage Billing</h1>
          <p className="text-sm text-slate-300">
            Manage your AI gateway credits, subscription plans, and invoice history.
          </p>
        </div>

        <Button
          onClick={() => billingMutation.mutate()}
          disabled={billingMutation.isPending}
          className="bg-white hover:bg-slate-100 text-slate-900 font-bold gap-x-2 shadow-lg"
        >
          <CreditCard className="size-4" /> Customer Billing Portal <ExternalLink className="size-3" />
        </Button>
      </div>

      {/* Credit Usage Progress Meter */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-x-2">
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-500">
              <Zap className="size-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">AI Gateway Credit Balance</h3>
              <p className="text-xs text-slate-500">Resets monthly on the 1st of every month</p>
            </div>
          </div>
          <span className="font-extrabold text-lg text-slate-900 dark:text-slate-100">
            {availableCredits} / {totalCredits} Credits Available
          </span>
        </div>

        <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-full transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span>{Math.round(progressPct)}% of allocation available</span>
          <Button variant="link" onClick={onOpen} className="text-blue-500 h-auto p-0 font-bold">
            Refill Credits →
          </Button>
        </div>
      </div>

      {/* Billing Cycle Toggle */}
      <div className="flex items-center justify-center gap-x-4 pt-4">
        <span className={`text-sm font-semibold ${billingCycle === "monthly" ? "text-slate-900 dark:text-slate-100" : "text-slate-400"}`}>
          Monthly Billing
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setBillingCycle(billingCycle === "annual" ? "monthly" : "annual")}
          className="rounded-full px-3 h-8 border-slate-300 dark:border-slate-700"
        >
          {billingCycle === "annual" ? "Annual (Save 20%)" : "Switch to Annual"}
        </Button>
        <span className={`text-sm font-semibold ${billingCycle === "annual" ? "text-blue-600 dark:text-blue-400" : "text-slate-400"}`}>
          Annual Billing (20% OFF)
        </span>
      </div>

      {/* Plans Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`relative bg-white dark:bg-slate-900 rounded-2xl p-6 border flex flex-col justify-between transition-all ${
              plan.popular
                ? "border-blue-500 ring-2 ring-blue-500/20 shadow-xl"
                : "border-slate-200 dark:border-slate-800 shadow-sm"
            }`}
          >
            {plan.popular && (
              <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white font-extrabold px-3 py-1">
                MOST POPULAR
              </Badge>
            )}

            <div className="space-y-4">
              <div>
                <h3 className="font-extrabold text-xl text-slate-900 dark:text-slate-100">{plan.name}</h3>
                <p className="text-xs text-slate-500 mt-1">{plan.description}</p>
              </div>

              <div className="flex items-baseline gap-x-1">
                <span className="text-4xl font-extrabold text-slate-900 dark:text-slate-100">{plan.price}</span>
                <span className="text-xs text-slate-400">{plan.period}</span>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5">
                {plan.features.map((feat, i) => (
                  <div key={i} className="flex items-center gap-x-2 text-xs text-slate-600 dark:text-slate-300">
                    <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <Button
              onClick={onOpen}
              disabled={plan.disabled}
              className={`w-full mt-6 font-bold gap-x-1 ${
                plan.popular
                  ? "bg-blue-600 hover:bg-blue-700 text-white"
                  : "bg-slate-900 hover:bg-slate-800 text-white"
              }`}
            >
              {plan.ctaText} <ArrowRight className="size-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
