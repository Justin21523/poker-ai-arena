import { useMemo } from "react";
import { useGameStore } from "@/store/gameStore";
import { Button } from "@/components/ui/Button";
import { getOldMaidExtras } from "@/games/old-maid/state";
import { handSize } from "@/core/cards/hand";
import { pick } from "@/utils/random";
import type { GameAction } from "@/types/game";

/**
 * Phase 3 debug-friendly HUD: shows current turn, hand sizes, and a
 * "Draw Random" button for the human. Full card-selection UI arrives in Batch 5.
 */
export function GameHUD() {
  const state = useGameStore((s) => s.gameState);
  const submitAction = useGameStore((s) => s.submitAction);

  const extras = useMemo(
    () => (state ? getOldMaidExtras(state.extras) : null),
    [state],
  );

  if (!state) {
    return (
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-400">
        No active game.
      </div>
    );
  }

  const activeId = state.turn?.activePlayerId;
  const activeSeat = state.seats.find((s) => s.id === activeId);
  const offererSeat = state.seats.find((s) => s.id === extras?.offererId);
  const isHumanTurn = activeSeat?.kind === "human" && state.phase === "playing";
  
  // Find the last AI log entry to show its thought process
  const lastAILog = state?.log ? [...state.log].reverse().find(l => l.level === "ai") : null;
  const aiTrace = lastAILog?.details?.trace as Array<{node: string, status: string, note?: string}> | undefined;

  const handleDrawRandom = () => {
    const actions = state.turn?.legalActions ?? [];
    if (actions.length === 0) return;
    const action: GameAction = pick(actions, Math.random);
    submitAction(action);
  };

  return (
    <div className="flex h-full flex-col gap-4 overflow-hidden">
      {/* Status panel */}
      <section className="rounded-lg border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Status
          </h3>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
              state.phase === "playing"
                ? "bg-emerald-500/20 text-emerald-400"
                : state.phase === "finished"
                  ? "bg-amber-500/20 text-amber-400"
                  : "bg-slate-700 text-slate-300"
            }`}
          >
            {state.phase}
          </span>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-300">
          <dt className="text-slate-500">Turn</dt>
          <dd>#{state.turn?.turnNumber ?? 0}</dd>
          <dt className="text-slate-500">Offerer</dt>
          <dd>{offererSeat?.name ?? "—"}</dd>
          <dt className="text-slate-500">Drawer</dt>
          <dd>
            {activeSeat?.name ?? "—"}
            {state.turn?.aiThinking && (
              <span className="ml-2 animate-pulse text-amber-400">thinking…</span>
            )}
          </dd>
        </dl>
      </section>

      {/* Players */}
      <section className="rounded-lg border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-slate-400">
          Players
        </h3>
        <ul className="space-y-1.5">
          {state.seats.map((seat) => {
            const hand = state.hands[seat.id];
            const size = hand ? handSize(hand) : 0;
            const isActive = seat.id === activeId;
            const isOfferer = seat.id === extras?.offererId;
            return (
              <li
                key={seat.id}
                className={`flex items-center justify-between rounded-md px-2 py-1.5 text-sm ${
                  isActive ? "bg-amber-500/10 ring-1 ring-amber-500/40" : ""
                } ${seat.eliminated ? "opacity-40" : ""}`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      seat.kind === "human" ? "bg-sky-400" : "bg-violet-400"
                    }`}
                  />
                  <span className="font-medium text-slate-100">{seat.name}</span>
                  {seat.eliminated && (
                    <span className="text-xs text-emerald-400">safe</span>
                  )}
                  {isOfferer && !seat.eliminated && (
                    <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] uppercase text-slate-300">
                      offering
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs text-slate-400">
                  {size} {size === 1 ? "card" : "cards"}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
      
      {/* AI Mind (New Section) */}
      {lastAILog && (
        <section className="rounded-lg border border-violet-900/50 bg-violet-950/30 p-4">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-violet-300">
            🧠 AI Mind ({state?.seats.find(s => s.id === lastAILog.playerId)?.name})
          </h3>
          <p className="mb-2 text-xs text-violet-200">
            <span className="font-bold">Reason:</span> {lastAILog.details?.reason as string}
          </p>
          {aiTrace && aiTrace.length > 0 && (
            <div className="max-h-24 overflow-y-auto rounded bg-black/30 p-2 font-mono text-[10px] text-violet-300">
              {aiTrace.map((t, i) => (
                <div key={i} className="flex gap-2">
                  <span className={t.status === "success" ? "text-emerald-400" : "text-red-400"}>
                    [{t.status}]
                  </span>
                  <span className="text-slate-400">{t.node}:</span>
                  <span>{t.note}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Action panel & Log remain the same ... */}
      <section className="rounded-lg border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-slate-400">
          Your Turn
        </h3>
        {state.phase === "finished" ? (
          <div className="rounded-md bg-amber-500/10 p-3 text-sm text-amber-200">
            <p className="font-semibold">Game over</p>
            <p className="text-xs text-amber-300/80">
              Winners:{" "}
              {state.winners
                .map((id) => state.seats.find((s) => s.id === id)?.name ?? id)
                .join(", ") || "—"}
            </p>
          </div>
        ) : isHumanTurn ? (
          <div className="space-y-2">
            <p className="text-xs text-slate-400">
              Draw a card from{" "}
              <span className="font-semibold text-slate-200">
                {offererSeat?.name}
              </span>
              's hand (
              {state.turn?.legalActions.length ?? 0} cards face-down).
            </p>
            <Button size="md" onClick={handleDrawRandom} className="w-full">
              🎴 Draw Random Card
            </Button>
            <p className="text-[10px] text-slate-500">
              Full card-selection UI arrives in Batch 5.
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            {state.turn?.aiThinking
              ? "AI is thinking…"
              : `Waiting for ${activeSeat?.name ?? "next player"}…`}
          </p>
        )}
      </section>

      {/* Action log */}
      <section className="flex min-h-0 flex-1 flex-col rounded-lg border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-slate-400">
          Log
        </h3>
        <div className="flex-1 space-y-1 overflow-y-auto pr-1 font-mono text-[11px] leading-relaxed text-slate-400">
          {state.log.length === 0 ? (
            <p className="italic">No events yet.</p>
          ) : (
            [...state.log].reverse().map((entry) => (
              <div
                key={entry.id}
                className={`rounded px-2 py-1 ${
                  entry.level === "system"
                    ? "bg-slate-800/60 text-slate-300"
                    : entry.level === "action"
                      ? "bg-sky-900/30 text-sky-200"
                      : ""
                }`}
              >
                <span className="mr-2 text-slate-500">#{entry.turnNumber}</span>
                {entry.message}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}