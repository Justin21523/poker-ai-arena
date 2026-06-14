import { Button } from "@/components/ui/Button";
import { useUIStore } from "@/store/uiStore";

export function MainMenu() {
  const setView = useUIStore((s) => s.setView);

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6">
      <header className="mb-12 text-center">
        <h1 className="bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 bg-clip-text text-6xl font-black tracking-tight text-transparent drop-shadow-lg">
          Poker AI Arena
        </h1>
        <p className="mt-4 text-lg text-slate-400">
          Master the cards. Outsmart the machine.
        </p>
      </header>

      <div className="flex w-full max-w-xs flex-col gap-4">
        <Button size="lg" onClick={() => setView("lobby")}>
          Play vs AI
        </Button>
        <Button size="lg" variant="secondary" disabled>
          Multiplayer (Coming Soon)
        </Button>
        <Button size="lg" variant="ghost" disabled>
          Settings
        </Button>
      </div>

      <footer className="absolute bottom-6 text-xs text-slate-600">
        v0.1.0 · Phase 1 Batch 2
      </footer>
    </div>
  );
}