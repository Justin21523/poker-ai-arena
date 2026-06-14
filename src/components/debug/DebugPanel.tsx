import { useDebugStore } from "@/store/debugStore";
import { useGameStore } from "@/store/gameStore";
import { StateInspector } from "./StateInspector";
import { Button } from "../ui/Button";
import { useState } from "react";

export function DebugPanel() {
  const show = useDebugStore((s) => s.showDebugPanel);
  const togglePanel = useDebugStore((s) => s.toggleDebugPanel);
  const revealAll = useDebugStore((s) => s.revealAllCards);
  const toggleReveal = useDebugStore((s) => s.toggleRevealAllCards);
  
  const gameState = useGameStore((s) => s.gameState);
  const forceEnd = useGameStore((s) => s.forceEndGame);
  const restart = useGameStore((s) => s.restartGame);

  const [tab, setTab] = useState<"controls" | "state">("controls");

  if (!show) {
    return (
      <button
        onClick={togglePanel}
        className="fixed bottom-4 right-4 z-50 rounded-full bg-rose-600 p-3 text-white shadow-lg transition-colors hover:bg-rose-500"
        title="Open Debug Panel"
      >
        🐞
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 top-4 z-50 flex w-96 flex-col rounded-xl border border-slate-700 bg-slate-900/95 shadow-2xl backdrop-blur">
      <header className="flex items-center justify-between border-b border-slate-700 p-3">
        <h3 className="font-bold text-rose-400">🐞 Debug Panel</h3>
        <button onClick={togglePanel} className="text-slate-400 hover:text-white">✕</button>
      </header>

      <div className="flex border-b border-slate-700">
        <button 
          className={`flex-1 p-2 text-sm ${tab === "controls" ? "bg-slate-800 text-white" : "text-slate-400"}`}
          onClick={() => setTab("controls")}
        >
          Controls
        </button>
        <button 
          className={`flex-1 p-2 text-sm ${tab === "state" ? "bg-slate-800 text-white" : "text-slate-400"}`}
          onClick={() => setTab("state")}
        >
          State
        </button>
      </div>

      <div className="flex-1 overflow-hidden p-4">
        {tab === "controls" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input 
                  type="checkbox" 
                  checked={revealAll} 
                  onChange={toggleReveal}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-rose-500 focus:ring-rose-500"
                />
                Reveal All Cards (X-Ray)
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button size="sm" variant="danger" onClick={forceEnd} disabled={!gameState || gameState.phase === "finished"}>
                Force End
              </Button>
              <Button size="sm" variant="secondary" onClick={restart} disabled={!gameState}>
                Restart
              </Button>
            </div>

            <div className="rounded bg-slate-800 p-3 text-xs text-slate-400">
              <p className="mb-1 font-bold text-slate-300">Current Turn</p>
              <p>Active: {gameState?.turn?.activePlayerId || "None"}</p>
              <p>Phase: {gameState?.phase || "None"}</p>
              <p>Seed: {gameState ? "Loaded" : "None"}</p>
            </div>
          </div>
        )}

        {tab === "state" && (
          <StateInspector data={gameState} />
        )}
      </div>
    </div>
  );
}