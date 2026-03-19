import { useDroppable } from "@dnd-kit/core";

export function TrashZone() {
  const { setNodeRef, isOver } = useDroppable({ id: "trash", data: { type: "trash" } });

  return (
    <div className="flex justify-end mt-3">
      <div
        ref={setNodeRef}
        className={`w-12 h-12 rounded-full flex items-center justify-center text-xl border-2 border-dashed transition-colors ${isOver ? "border-red-400 bg-red-900/50 scale-110" : "border-gray-600 bg-gray-800"}`}
      >
        🗑️
      </div>
    </div>
  );
}
