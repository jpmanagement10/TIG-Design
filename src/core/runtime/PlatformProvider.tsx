"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { PlatformKernel } from "../kernel/platform-kernel";
import { EventBus } from "../events/event-bus";
import { CommandBus } from "../commands/command-bus";
import { TelemetryLogger } from "../logging/telemetry";
import { FabricRendererAdapter } from "@/modules/renderer/fabric-adapter";
import { PluginSandboxManager } from "../plugins/sandbox-manager";

const PlatformContext = createContext<PlatformKernel | null>(null);

/**
 * Provider context that manages the client-side creative operating system kernel lifecycle.
 */
export const PlatformProvider: React.FC<{ readonly children: React.ReactNode }> = ({ children }) => {
  const [kernel] = useState(() => {
    const k = new PlatformKernel();

    // 1. Initialize client-side services
    const eventBus = new EventBus();
    k.container.register("EventBus", eventBus);

    const commandBus = new CommandBus();
    k.container.register("CommandBus", commandBus);

    const telemetry = new TelemetryLogger();
    k.container.register("Telemetry", telemetry);

    const rendererAdapter = new FabricRendererAdapter();
    k.container.register("RendererAdapter", rendererAdapter);

    const pluginManager = new PluginSandboxManager();
    k.container.register("PluginSandboxManager", pluginManager);

    return k;
  });

  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        await kernel.startup();
        if (active) {
          setInitialized(true);
        }
      } catch (err) {
        console.error("PlatformProvider: Failed to initialize kernel:", err);
      }
    };
    init();
    return () => {
      active = false;
      kernel.shutdown();
    };
  }, [kernel]);

  if (!initialized) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#0B0D0F] font-sans text-white">
        <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
        <div className="text-sm font-medium tracking-wide text-neutral-400 uppercase">Initializing platform kernel...</div>
      </div>
    );
  }

  return (
    <PlatformContext.Provider value={kernel}>
      {children}
    </PlatformContext.Provider>
  );
};

/**
 * Hook to retrieve the platform kernel and resolve services.
 */
export const usePlatform = (): PlatformKernel => {
  const context = useContext(PlatformContext);
  if (!context) {
    throw new Error("usePlatform must be used within a PlatformProvider");
  }
  return context;
};
