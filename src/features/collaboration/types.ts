export interface PeerUser {
  id: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  color: string;
  status: "active" | "idle" | "away";
}

export interface PeerCursor {
  userId: string;
  userName: string;
  color: string;
  x: number;
  y: number;
  activeTool?: string;
  lastUpdated: number;
}

export interface PeerSelection {
  userId: string;
  userName: string;
  color: string;
  selectedObjectIds: string[];
  bounds?: { left: number; top: number; width: number; height: number };
}

export type CollaborationEventType =
  | "PEER_JOIN"
  | "PEER_LEAVE"
  | "CURSOR_MOVE"
  | "SELECTION_CHANGE"
  | "CANVAS_MUTATION";

export interface CollaborationMessage {
  type: CollaborationEventType;
  projectId: string;
  senderId: string;
  timestamp: number;
  payload: any;
}
