import { useState, useRef } from "react";
import { DndContext, TouchSensor, MouseSensor, useSensor, useSensors } from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import type { Player, CourtPositions, Sub } from "./types";
import { CourtSlot } from "./components/CourtSlot";
import { Bench } from "./components/Bench";
import { TrashZone } from "./components/TrashZone";
import { buildChains } from "./chains";

const EMPTY_COURT: CourtPositions = [null, null, null, null, null, null, null];

function App() {
  const [court, setCourt] = useState<CourtPositions>([...EMPTY_COURT]);
  const [bench, setBench] = useState<Player[]>([]);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [newNumber, setNewNumber] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [playedIds, setPlayedIds] = useState<Set<string>>(new Set());
  const [showHelp, setShowHelp] = useState(false);
  const startingLineup = useRef<{ court: CourtPositions; bench: Player[] }>({ court: [...EMPTY_COURT], bench: [] });

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  );

  const addPlayer = () => {
    const trimmed = newNumber.trim();
    if (trimmed === "" || !/^\d{1,2}$/.test(trimmed)) return;
    const exists = bench.some((p) => p.number === trimmed) || court.some((p) => p?.number === trimmed);
    if (exists) return;
    setBench((b) => [...b, { id: `p-${trimmed}`, number: trimmed }]);
    setNewNumber("");
  };

  const saveLineup = () => {
    startingLineup.current = { court: [...court], bench: [...bench] };
    setSubs([]);
    setError("");
    setSaved(true);
    setPlayedIds(new Set(court.filter((p): p is Player => p !== null).map((p) => p.id)));
  };

  const newGame = () => {
    const allPlayers = [...bench, ...court.filter((p): p is Player => p !== null)];
    setCourt([...EMPTY_COURT]);
    setBench(allPlayers);
    setSubs([]);
    setError("");
    setSaved(false);
    setPlayedIds(new Set());
    startingLineup.current = { court: [...EMPTY_COURT], bench: allPlayers };
  };

  const startGame = () => {
    if (!saved) return;
    const starterIds = new Set(
      startingLineup.current.court.filter((p): p is Player => p !== null).map((p) => p.id)
    );
    // Collect all players from court and bench
    const allPlayers = [...court.filter((p): p is Player => p !== null), ...bench];
    const starters = allPlayers.filter((p) => starterIds.has(p.id));
    const nonStarters = allPlayers.filter((p) => !starterIds.has(p.id));
    // Restore starters to their saved positions
    const newCourt: CourtPositions = startingLineup.current.court.map((saved) =>
      saved ? starters.find((p) => p.id === saved.id) ?? null : null
    );
    setCourt(newCourt);
    setBench(nonStarters);
    setPlayedIds(starterIds);
    setError("");
  };

  const rotate = () => {
    setCourt((prev) => {
      const next = [...prev];
      const temp = next[1];
      next[1] = next[2];
      next[2] = next[3];
      next[3] = next[4];
      next[4] = next[5];
      next[5] = next[6];
      next[6] = temp;
      return next;
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    setError("");

    const player = active.data.current?.player as Player;
    const overData = over.data.current as { type: string; index?: number };

    if (overData?.type === "court" && overData.index !== undefined) {
      const targetIdx = overData.index;
      const displaced = court[targetIdx];
      const fromCourtIdx = court.findIndex((p) => p?.id === player.id);
      const fromBench = bench.some((p) => p.id === player.id);

      if (fromCourtIdx > 0) {
        setCourt((c) => {
          const next = [...c];
          next[fromCourtIdx] = displaced;
          next[targetIdx] = player;
          return next;
        });
      } else if (fromBench && displaced) {
        // Build chains from all subs
        const chains = buildChains(subs).map((c) => c.ids);

        // Check sub rule:
        // - If the bench player is in a chain, they can only replace someone in that chain
        // - If the court player is in a chain, they can be replaced by someone in that chain
        //   OR by an unchained player (extending the chain) if they're at the end of the chain
        const playerChain = chains.find((c) => c.includes(player.id));
        const displacedChain = chains.find((c) => c.includes(displaced.id));
        if (playerChain && !playerChain.includes(displaced.id)) {
          setError(`#${player.number} can only sub in for a player in their chain`);
          return;
        }
        if (displacedChain && !displacedChain.includes(player.id)) {
          // Allow unchained player to extend the chain at either end
          const isEnd = displacedChain[displacedChain.length - 1] === displaced.id
            || displacedChain[0] === displaced.id;
          if (!isEnd || playerChain) {
            setError(`#${displaced.number} can only be replaced by a player in their chain`);
            return;
          }
        }

        setBench((b) => b.filter((p) => p.id !== player.id));
        setCourt((c) => {
          const next = [...c];
          next[targetIdx] = player;
          return next;
        });
        setBench((b) => [...b, displaced]);
        setSubs((s) => [...s, { playerIn: player, playerOut: displaced, position: targetIdx }]);
        setPlayedIds((s) => new Set(s).add(player.id));
      } else if (fromBench && !displaced) {
        // Dropping onto empty slot — no sub tracking needed
        setBench((b) => b.filter((p) => p.id !== player.id));
        setCourt((c) => {
          const next = [...c];
          next[targetIdx] = player;
          return next;
        });
        setPlayedIds((s) => new Set(s).add(player.id));
      }
    } else if (over.id === "bench") {
      const fromCourtIdx = court.findIndex((p) => p?.id === player.id);
      if (fromCourtIdx > 0) {
        setCourt((c) => c.map((p) => (p?.id === player.id ? null : p)));
        setBench((b) => [...b, player]);
      }
    } else if (over.id === "trash") {
      setCourt((c) => c.map((p) => (p?.id === player.id ? null : p)));
      setBench((b) => b.filter((p) => p.id !== player.id));
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 max-w-md mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">🏐 Volleyball Subs</h1>
        <div className="flex gap-2">
          <button onClick={() => setShowHelp(!showHelp)} className="w-8 h-8 rounded-full bg-gray-700 text-sm font-bold active:bg-gray-600">?</button>
          <button onClick={newGame} className="px-3 py-1.5 bg-purple-700 rounded font-semibold text-sm active:bg-purple-800">
            🆕 New Game
          </button>
        </div>
      </div>

      {showHelp && (
        <div className="mb-4 p-3 bg-gray-800 rounded-lg text-sm leading-relaxed">
          <ol className="list-decimal list-inside space-y-1">
            <li>Add players to your roster</li>
            <li>Drag players from bench onto the court to set the starting line-up</li>
            <li>Once ready, press <b>Save Starters</b></li>
            <li>Optionally pre-plan any substitutions before the game starts by dragging players from the bench onto the court for a player to replace later</li>
            <li>Press <b>Start</b> to bring back saved starters</li>
            <li>Press <b>Rotate</b> as the game moves on</li>
            <li>Drag players off the bench to replace a player on the court</li>
          </ol>
        </div>
      )}

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          inputMode="numeric"
          maxLength={2}
          value={newNumber}
          onChange={(e) => setNewNumber(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addPlayer()}
          placeholder="Player #"
          className="flex-1 px-3 py-2 rounded bg-gray-800 border border-gray-600 text-white"
        />
        <button onClick={addPlayer} className="px-4 py-2 bg-blue-600 rounded font-semibold">
          Add
        </button>
      </div>

      {error && (
        <div className="mb-3 px-3 py-2 bg-red-900/60 border border-red-600 rounded text-sm text-red-300">
          ⚠️ {error}
        </div>
      )}

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="bg-gray-800 rounded-lg p-4 mb-4">
          <div className="h-2 mb-3 rounded bg-white/20 border-y border-white/40 relative">
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[10px] text-white/50 bg-gray-800 px-2">NET</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 justify-items-center mb-3">
            <CourtSlot index={4} player={court[4]} />
            <CourtSlot index={3} player={court[3]} />
            <CourtSlot index={2} player={court[2]} />
          </div>
          <div className="grid grid-cols-3 gap-2 justify-items-center">
            <CourtSlot index={5} player={court[5]} />
            <CourtSlot index={6} player={court[6]} />
            <CourtSlot index={1} player={court[1]} />
          </div>
        </div>

        <div className="flex gap-2 mb-4">
          <button onClick={rotate} className="flex-1 py-3 bg-amber-600 rounded-lg font-bold text-lg active:bg-amber-700">
            🔄 Rotate
          </button>
          <button onClick={saveLineup} className="py-3 px-4 bg-green-700 rounded-lg font-bold active:bg-green-800">
            💾 Save Starters
          </button>
          {saved && <span className="flex items-center text-green-400 text-lg" title="Lineup saved">✅</span>}
          <button onClick={startGame} className="py-3 px-4 bg-teal-700 rounded-lg font-bold active:bg-teal-800">
            ▶️ Start
          </button>
        </div>

        <div className="mb-2 text-sm text-gray-400">Bench</div>
        <Bench players={bench} playedIds={playedIds} />
        <TrashZone />
      </DndContext>

      {subs.length > 0 && (() => {
        const chains = buildChains(subs);
        return (
          <div className="mt-4">
            <div className="text-sm text-gray-400 mb-2">Substitutions</div>
            <div className="flex flex-col gap-1">
              {chains.map((chain, i) => (
                <div key={i} className="text-sm bg-gray-800 rounded px-3 py-1.5">
                  {chain.numbers.map((n) => `#${n}`).join(" ↔ ")}
                </div>
              ))}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default App;
