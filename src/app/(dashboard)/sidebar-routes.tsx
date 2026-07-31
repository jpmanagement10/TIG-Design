"use client";

import { 
  CreditCard, 
  Crown, 
  Home, 
  MessageCircleQuestion,
  ShoppingBag,
  Briefcase,
  ShieldCheck
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { useCheckout } from "@/features/subscriptions/api/use-checkout";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

import { SidebarItem } from "./sidebar-item";

export const SidebarRoutes = () => {
  const mutation = useCheckout();
  const { shouldBlock, isLoading } = usePaywall();
  const session = useSession();
  const pathname = usePathname();

  const role = session.data?.user?.role;
  const isDesigner = role === "DESIGNER" || role === "ADMIN";
  const isAdmin = role === "ADMIN";

  return (
    <div className="flex flex-col gap-y-4 flex-1">
      {shouldBlock && !isLoading && (
        <>
          <div className="px-3">
            <Button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className="w-full rounded-xl border-none bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white font-semibold shadow-md transition"
              size="lg"
            >
              <Crown className="mr-2 size-4 fill-yellow-400 text-yellow-400" />
              Upgrade to Pro
            </Button>
          </div>
          <div className="px-3">
            <Separator />
          </div>
        </>
      )}

      {/* Main Routes */}
      <ul className="flex flex-col gap-y-1 px-3">
        <SidebarItem
          href="/"
          icon={Home}
          label="Home"
          isActive={pathname === "/"}
        />
        <SidebarItem
          href="/orders"
          icon={ShoppingBag}
          label="Orders & Requests"
          isActive={pathname.startsWith("/orders")}
        />
        {isDesigner && (
          <SidebarItem
            href="/designer"
            icon={Briefcase}
            label="Designer Workspace"
            isActive={pathname.startsWith("/designer")}
          />
        )}
        {isAdmin && (
          <SidebarItem
            href="/admin"
            icon={ShieldCheck}
            label="Admin Control"
            isActive={pathname.startsWith("/admin")}
          />
        )}
      </ul>

      <div className="px-3">
        <Separator />
      </div>

      {/* Secondary & Billing Routes */}
      <ul className="flex flex-col gap-y-1 px-3">
        <SidebarItem
          href="/billing"
          icon={CreditCard}
          label="Billing & Credits"
          isActive={pathname.startsWith("/billing")}
        />
        <SidebarItem
          href="mailto:support@tigdesign.com"
          icon={MessageCircleQuestion}
          label="Get Help"
        />
      </ul>
    </div>
  );
};
