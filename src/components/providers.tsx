"use client";

import { QueryProvider } from "@/components/query-provider";
import { PlatformProvider } from "@/core/runtime/PlatformProvider";

interface ProvidersProps {
  children: React.ReactNode;
};

export const Providers = ({ children }: ProvidersProps) => {
  return (
    <PlatformProvider>
      <QueryProvider>
        {children}
      </QueryProvider>
    </PlatformProvider>
  );
};
