import { useDroppable } from "@dnd-kit/core";
import type { Player } from "../types";
import { DraggablePlayer } from "./DraggablePlayer";

export function CourtSlot({ index, player }: { index: number; player: Player | null }) {
  const { setNodeRef, isOver } = useDroppable({ id: `court-${index}`, data: { type: "court", index } });

  return (
    <div
      ref={setNodeRef}
      className={`w-20 h-20 rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-0.5 ${isOver ? "border-green-400 bg-green-900/30" : "border-gray-400"}`}
    >
      <span className={`text-[10px] ${index === 1 ? "text-amber-400 font-bold" : "text-gray-400"}`}>
        P{index}{index === 1 ? " Serve" : ""}
      </span>
      {player ? (
        <DraggablePlayer player={player} hasPlayed />
      ) : (
        <span className="text-xs text-gray-500">—</span>
      )}
    </div>
  );
}
