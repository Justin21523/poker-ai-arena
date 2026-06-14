import { useGameStore } from "@/store/gameStore";
import { Button } from "@/components/ui/Button";
import { useUIStore } from "@/store/uiStore";

export function ResultModal() {
  const state = useGameStore((s) => s.gameState);
  const endGame = useGameStore((s) => s.endGame);
  const setView = useUIStore((s) => s.setView);

  if (!state || state.phase !== "finished") return null;

  const winners = state.winners.map(
    (id) => state.seats.find((s) => s.id === id)?.name ?? id
  );
  const loserSeat = state.seats.find((s) => !s.eliminated);

  const handleExit = () => {
    endGame();
    setView("lobby");
  };

  const handlePlayAgain = () => {
    endGame();
    // For now, just go back to lobby to select AI again
    setView("lobby"); 
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-2xl animate-in fade-in zoom-in duration-300">
        <h2 className="mb-6 text-center text-3xl font-bold text-amber-400">
          Game Over
        </h2>

        <div className="mb-8 space-y-4">
          {loserSeat && (
            <div className="rounded-lg border border-red-800 bg-red-900/30 p-4 text-center">
              <p className="text-sm uppercase tracking-wider text-red-300">
                The Old Maid
              </p>
              <p className="text-2xl font-bold text-red-100">{loserSeat.name}</p>
            </div>
          )}
          <div className="rounded-lg border border-emerald-800 bg-emerald-900/30 p-4 text-center">
            <p className="text-sm uppercase tracking-wider text-emerald-300">
              Winners
            </p>
            <p className="text-xl font-bold text-emerald-100">
              {winners.length > 0 ? winners.join(", ") : "Everyone survived?"}
            </p>
          </div>
        </div>

        <div className="flex gap-4">
          <Button variant="secondary" className="flex-1" onClick={handleExit}>
            Exit to Lobby
          </Button>
          <Button variant="primary" className="flex-1" onClick={handlePlayAgain}>
            Play Again
          </Button>
        </div>
      </div>
    </div>
  );
}