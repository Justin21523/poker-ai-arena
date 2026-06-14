import { useEffect } from "react";
import { useUIStore } from "@/store/uiStore";
import { useGameStore } from "@/store/gameStore";
import { MainMenu } from "@/components/layout/MainMenu";
import { GameLobby } from "@/components/layout/GameLobby";
import { GameCanvas } from "@/components/game/GameCanvas";
import { GameHUD } from "@/components/game/GameHUD";
import { ResultModal } from "@/components/game/ResultModal";
import { DebugPanel } from "@/components/debug/DebugPanel";
import { Button } from "@/components/ui/Button";
import { BigTwoHUD } from "@/components/game/BigTwoHUD";

function GameView() {
  const setView = useUIStore((s) => s.setView);
  const endGame = useGameStore((s) => s.endGame);
  const gameState = useGameStore((s) => s.gameState);

  useEffect(() => {
    // If we land in game view without state, return to lobby
    if (!gameState) {
      setView("lobby");
    }
  }, [gameState, setView]);

  const handleExit = () => {
    endGame();
    setView("lobby");
  };

  return (
    <div className="flex h-screen w-full flex-col bg-slate-950 p-4">
      <header className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-100">
            {gameState?.modeId === "big-two" ? "Big Two" : "Old Maid"}
          </h2>
          <p className="text-xs text-slate-500">Phase 2 · Batch 7 — Big Two Engine online</p>
        </div>
        <Button variant="danger" onClick={handleExit}>← Exit to Lobby</Button>
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[1fr_360px]">
        <div className="min-h-0">
          <GameCanvas />
        </div>
        <aside className="min-h-0 overflow-hidden">
          {gameState?.modeId === "big-two" ? <BigTwoHUD /> : <GameHUD />}
        </aside>
      </main>

      {/* Overlay Modal */}
      <ResultModal />
      {/* Global Debug Panel */}
      <DebugPanel />
    </div>
  );
}

export function App() {
  const view = useUIStore((s) => s.view);

  if (view === "menu") return <MainMenu />;
  if (view === "lobby") return <GameLobby />;
  if (view === "game") return <GameView />;
  return <MainMenu />;
}