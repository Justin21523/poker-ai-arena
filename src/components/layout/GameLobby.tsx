import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useUIStore } from "@/store/uiStore";
import { useGameStore, buildOldMaidRoster, buildBigTwoRoster, type OldMaidAIType, type BigTwoAIType } from "@/store/gameStore";
import type { GameModeId } from "@/types/game";

const GAME_MODES: { id: GameModeId; name: string; desc: string; available: boolean }[] = [
  { id: "old-maid", name: "Old Maid", desc: "Draw and discard. Don't be left with the Maid!", available: true },
  { id: "big-two", name: "Big Two", desc: "Climb the ranks. First to empty wins.", available: true },
];

const OLD_MAID_AI_OPTIONS: { value: OldMaidAIType; label: string }[] = [
  { value: "random", label: "Random (Easy)" },
  { value: "basic", label: "Rule-Based (Normal)" },
  { value: "bt", label: "Behavior Tree (Hard)" },
];

const BIG_TWO_AI_OPTIONS: { value: BigTwoAIType; label: string }[] = [
  { value: "random", label: "Random (Easy)" },
  { value: "basic", label: "Rule-Based (Normal)" },
  { value: "bt", label: "Behavior Tree (Hard)" },
];

function AISelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-400">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-100 focus:border-amber-500 focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}

export function GameLobby() {
  const setView = useUIStore((s) => s.setView);
  const startGame = useGameStore((s) => s.startGame);
  const [selectedMode, setSelectedMode] = useState<GameModeId>("old-maid");

  // Old Maid AI config
  const [omAi1, setOmAi1] = useState<OldMaidAIType>("basic");
  const [omAi2, setOmAi2] = useState<OldMaidAIType>("bt");

  // Big Two AI config (3 AI opponents)
  const [btAi1, setBtAi1] = useState<BigTwoAIType>("random");
  const [btAi2, setBtAi2] = useState<BigTwoAIType>("basic");
  const [btAi3, setBtAi3] = useState<BigTwoAIType>("bt");

  const handleStart = () => {
    let roster;
    if (selectedMode === "old-maid") {
      roster = buildOldMaidRoster(omAi1, omAi2);
    } else if (selectedMode === "big-two") {
      roster = buildBigTwoRoster(btAi1, btAi2, btAi3);
    } else {
      return;
    }
    startGame(selectedMode, roster);
    setView("game");
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 p-8 text-slate-100">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-3xl font-bold">Game Lobby</h2>
          <Button variant="ghost" onClick={() => setView("menu")}>← Back</Button>
        </div>

        {/* Game mode selector */}
        <div className="mb-8">
          <h3 className="mb-4 text-xl font-semibold text-slate-300">Select Game Mode</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {GAME_MODES.map((mode) => (
              <button
                key={mode.id}
                disabled={!mode.available}
                onClick={() => setSelectedMode(mode.id)}
                className={`flex flex-col items-start rounded-xl border p-6 text-left transition-all ${
                  selectedMode === mode.id
                    ? "border-amber-500 bg-slate-800 ring-2 ring-amber-500/50"
                    : "border-slate-800 bg-slate-900"
                } ${!mode.available ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
              >
                <span className="text-lg font-bold">{mode.name}</span>
                <p className="mt-2 text-sm text-slate-400">{mode.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* AI opponent config — Old Maid */}
        {selectedMode === "old-maid" && (
          <div className="mb-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h3 className="mb-4 text-xl font-semibold text-slate-300">AI Opponents</h3>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <AISelect
                label="Player 2 — Alice"
                value={omAi1}
                options={OLD_MAID_AI_OPTIONS}
                onChange={(v) => setOmAi1(v as OldMaidAIType)}
              />
              <AISelect
                label="Player 3 — Bob"
                value={omAi2}
                options={OLD_MAID_AI_OPTIONS}
                onChange={(v) => setOmAi2(v as OldMaidAIType)}
              />
            </div>
          </div>
        )}

        {/* AI opponent config — Big Two */}
        {selectedMode === "big-two" && (
          <div className="mb-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h3 className="mb-4 text-xl font-semibold text-slate-300">AI Opponents</h3>
            <p className="mb-4 text-sm text-slate-500">You (Player 1) vs. 3 AI players</p>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <AISelect
                label="Player 2 — Alice"
                value={btAi1}
                options={BIG_TWO_AI_OPTIONS}
                onChange={(v) => setBtAi1(v as BigTwoAIType)}
              />
              <AISelect
                label="Player 3 — Bob"
                value={btAi2}
                options={BIG_TWO_AI_OPTIONS}
                onChange={(v) => setBtAi2(v as BigTwoAIType)}
              />
              <AISelect
                label="Player 4 — Charlie"
                value={btAi3}
                options={BIG_TWO_AI_OPTIONS}
                onChange={(v) => setBtAi3(v as BigTwoAIType)}
              />
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <Button size="lg" onClick={handleStart}>Start Game →</Button>
        </div>
      </div>
    </div>
  );
}
