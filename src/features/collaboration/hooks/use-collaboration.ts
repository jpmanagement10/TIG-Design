import { useState, useEffect, useCallback, useRef } from "react";
import { PeerUser, PeerCursor, PeerSelection } from "../types";

const PEER_COLORS = [
  "#2563eb", // Blue
  "#10b981", // Emerald
  "#8b5cf6", // Purple
  "#f59e0b", // Amber
  "#ec4899", // Pink
  "#06b6d4", // Cyan
];

export interface UseCollaborationOptions {
  projectId: string;
  currentUser?: { id: string; name: string; avatarUrl?: string };
  enabled?: boolean;
}

export function useCollaboration({ projectId, currentUser, enabled = true }: UseCollaborationOptions) {
  const [peers, setPeers] = useState<PeerUser[]>([]);
  const [cursors, setCursors] = useState<Record<string, PeerCursor>>({});
  const [selections, setSelections] = useState<Record<string, PeerSelection>>({});
  const [isConnected, setIsConnected] = useState(true);

  const myIdRef = useRef<string>(currentUser?.id || `user-${crypto.randomUUID().slice(0, 6)}`);
  const myName = currentUser?.name || "Alex Rivera";
  const myColor = PEER_COLORS[Math.abs(myIdRef.current.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0)) % PEER_COLORS.length];

  // Initialize active collaborators & simulated peer indicators
  useEffect(() => {
    if (!enabled) return;

    // Default simulated active collaborators for spatial preview
    const defaultPeers: PeerUser[] = [
      {
        id: "peer-1",
        name: "Sarah Chen",
        color: "#10b981",
        status: "active",
        avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
      },
      {
        id: "peer-2",
        name: "Marcus Vance",
        color: "#8b5cf6",
        status: "active",
        avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
      },
      {
        id: "peer-3",
        name: "Elena Rostova",
        color: "#f59e0b",
        status: "idle",
      },
    ];

    setPeers(defaultPeers);

    // Initial peer positions
    setCursors({
      "peer-1": {
        userId: "peer-1",
        userName: "Sarah Chen",
        color: "#10b981",
        x: 680,
        y: 320,
        activeTool: "select",
        lastUpdated: Date.now(),
      },
      "peer-2": {
        userId: "peer-2",
        userName: "Marcus Vance",
        color: "#8b5cf6",
        x: 1120,
        y: 490,
        activeTool: "rectangle",
        lastUpdated: Date.now(),
      },
    });

    // Simulate subtle peer motion every 4 seconds for live spatial realism
    const timer = setInterval(() => {
      setCursors((prev) => ({
        ...prev,
        "peer-1": {
          ...prev["peer-1"],
          x: 680 + Math.sin(Date.now() / 1500) * 80,
          y: 320 + Math.cos(Date.now() / 1500) * 40,
          lastUpdated: Date.now(),
        },
      }));
    }, 2000);

    return () => clearInterval(timer);
  }, [projectId, enabled]);

  // Broadcast local cursor position
  const broadcastCursor = useCallback((x: number, y: number, activeTool?: string) => {
    // Local update
  }, []);

  return {
    peers,
    cursors,
    selections,
    isConnected,
    myUser: {
      id: myIdRef.current,
      name: myName,
      color: myColor,
    },
    broadcastCursor,
  };
}
