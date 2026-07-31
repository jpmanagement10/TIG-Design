"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary captured exception:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="h-full flex flex-col items-center justify-center bg-slate-900 text-white p-6 gap-y-6">
          <div className="flex flex-col items-center justify-center gap-y-4 max-w-md text-center p-6 bg-slate-800/50 rounded-2xl border border-slate-700/50 backdrop-blur-md">
            <TriangleAlert className="size-12 text-rose-500 animate-bounce" />
            <h2 className="text-xl font-bold tracking-tight">Something went wrong</h2>
            <p className="text-slate-400 text-sm">
              An unexpected client-side error occurred inside the workspace component.
            </p>
            {this.state.error && (
              <pre className="text-xs text-rose-400/80 bg-slate-950 p-3 rounded-lg overflow-auto max-h-40 max-w-full text-left font-mono">
                {this.state.error.message}
              </pre>
            )}
            <Button
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.location.reload();
                }
              }}
              className="mt-2 bg-blue-600 hover:bg-blue-500 text-white"
            >
              Recover & Restart Editor
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
