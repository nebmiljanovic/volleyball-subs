import { useDraggable } from "@dnd-kit/core";
import type { Player } from "../types";

export function DraggablePlayer({ player }: { player: Player }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: player.id, data: { player } });

  const style = transform
    ? { transform: `translate(${transform.x}px, ${transform.y}px)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={style}
      className={`w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center text-lg font-bold touch-none select-none cursor-grab active:cursor-grabbing ${isDragging ? "opacity-50 z-50" : ""}`}
    >
      {player.number}
    </div>
  );
}
