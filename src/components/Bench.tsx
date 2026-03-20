import { useDroppable } from "@dnd-kit/core";
import type { Player } from "../types";
import { DraggablePlayer } from "./DraggablePlayer";

export function Bench({ players, playedIds }: { players: Player[]; playedIds: Set<string> }) {
  const { setNodeRef, isOver } = useDroppable({ id: "bench", data: { type: "bench" } });

  return (
    <div
      ref={setNodeRef}
      className={`min-h-[72px] p-3 rounded-lg border-2 border-dashed flex flex-wrap gap-2 ${isOver ? "border-green-400 bg-green-900/30" : "border-gray-500"}`}
    >
      {players.length === 0 && <span className="text-gray-500 text-sm">Drag players here</span>}
      {players.map((p) => (
        <DraggablePlayer key={p.id} player={p} hasPlayed={playedIds.has(p.id)} />
      ))}
    </div>
  );
}
