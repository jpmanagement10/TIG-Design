import React from "react";
import { MousePointer2 } from "lucide-react";
import { PeerCursor } from "@/features/collaboration/types";

interface MultiplayerCursorsProps {
  cursors: Record<string, PeerCursor>;
  zoom?: number;
  panX?: number;
  panY?: number;
}

export const MultiplayerCursors = ({
  cursors,
  zoom = 1,
  panX = 0,
  panY = 0,
}: MultiplayerCursorsProps) => {
  const cursorList = Object.values(cursors);

  if (cursorList.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-[30]">
      {cursorList.map((cursor) => {
        const screenX = cursor.x * zoom + panX;
        const screenY = cursor.y * zoom + panY;

        return (
          <div
            key={cursor.userId}
            className="absolute transition-all duration-300 ease-out flex items-center gap-x-1"
            style={{
              transform: `translate3d(${screenX}px, ${screenY}px, 0)`,
            }}
          >
            {/* Vector Mouse Cursor Arrow */}
            <MousePointer2
              className="w-5 h-5 drop-shadow-md"
              style={{
                color: cursor.color,
                fill: cursor.color,
              }}
            />

            {/* Username Badge Pill */}
            <div
              className="px-2 py-0.5 text-[11px] font-bold text-white rounded-full shadow-lg flex items-center gap-x-1 border border-white/20 whitespace-nowrap"
              style={{ backgroundColor: cursor.color }}
            >
              <span>{cursor.userName}</span>
              {cursor.activeTool && (
                <span className="opacity-75 text-[9px] uppercase font-mono">
                  [{cursor.activeTool}]
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
