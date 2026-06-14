import { useState, useMemo } from "react";
import { useGameStore } from "@/store/gameStore";
import { Button } from "@/components/ui/Button";
import { getBigTwoExtras } from "@/games/big-two/state";
import type { CardId } from "@/types/cards";
import type { BigTwoPlayAction, BigTwoPassAction } from "@/games/big-two/rules";
import { cardLabel } from "@/core/cards/card";

export function BigTwoHUD() {
  const state = useGameStore((s) => s.gameState);
  const submitAction = useGameStore((s) => s.submitAction);
  const [selectedIds, setSelectedIds] = useState<Set<CardId>>(new Set());

  const extras = useMemo(() => (state ? getBigTwoExtras(state.extras) : null), [state]);

  if (!state || !extras) return null;

  const humanSeat = state.seats.find((s) => s.kind === "human");
  const humanId = humanSeat?.id;
  const isHumanTurn = state.turn?.activePlayerId === humanId && state.phase === "playing";
  const humanHand = humanId ? state.hands[humanId]?.cards ?? [] : [];
  const activeId = state.turn?.activePlayerId;

  // Latest AI decision log entry (for BT trace)
  const lastAILog = state.log.length
    ? [...state.log].reverse().find((l) => l.level === "ai")
    : null;
  const aiTrace = lastAILog?.details?.trace as
    | Array<{ node: string; status: string; note?: string }>
    | undefined;

  const toggleSelect = (id: CardId) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handlePlay = () => {
    if (!humanId || selectedIds.size === 0) return;
    const action: BigTwoPlayAction = {
      type: "play",
      playerId: humanId,
      payload: { cardIds: Array.from(selectedIds) },
    };
    const res = submitAction(action);
    if (res.ok) setSelectedIds(new Set());
    else alert(res.error);
  };

  const handlePass = () => {
    if (!humanId) return;
    const action: BigTwoPassAction = { type: "pass", playerId: humanId };
    submitAction(action);
  };

  const canPass = extras.lastPlayedHand !== null && extras.leadPlayerId !== humanId;

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto">

      {/* Players */}
      <section className="rounded-lg border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Players</h3>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
            state.phase === "playing"
              ? "bg-emerald-500/20 text-emerald-400"
              : state.phase === "finished"
                ? "bg-amber-500/20 text-amber-400"
                : "bg-slate-700 text-slate-300"
          }`}>{state.phase}</span>
        </div>
        <ul className="space-y-1.5">
          {state.seats.map((seat) => {
            const handSize = state.hands[seat.id]?.cards.length ?? 0;
            const isActive = seat.id === activeId;
            const isLead = seat.id === extras.leadPlayerId;
            return (
              <li
                key={seat.id}
                className={`flex items-center justify-between rounded-md px-2 py-1.5 text-sm ${
                  isActive ? "bg-amber-500/10 ring-1 ring-amber-500/40" : ""
                } ${seat.eliminated ? "opacity-40" : ""}`}
              >
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${
                    seat.kind === "human" ? "bg-sky-400" : "bg-violet-400"
                  }`} />
                  <span className="font-medium text-slate-100">{seat.name}</span>
                  {isLead && !isActive && (
                    <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] uppercase text-slate-300">lead</span>
                  )}
                  {state.turn?.aiThinking && isActive && (
                    <span className="animate-pulse text-xs text-amber-400">thinking…</span>
                  )}
                  {seat.eliminated && (
                    <span className="text-xs text-emerald-400">finished</span>
                  )}
                </div>
                <span className="font-mono text-xs text-slate-400">
                  {handSize} {handSize === 1 ? "card" : "cards"}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Table Status */}
      <section className="rounded-lg border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-slate-400">Table</h3>
        <div className="min-h-[52px] rounded bg-slate-800 p-2 text-center">
          {extras.lastPlayedHand ? (
            <div>
              <p className="text-xs text-slate-400">
                {state.seats.find((s) => s.id === extras.lastPlayerId)?.name} played:
              </p>
              <p className="text-lg font-bold uppercase text-amber-400">
                {extras.lastPlayedHand.type.replace("_", " ")}
              </p>
              <p className="font-mono text-sm text-slate-200">
                {extras.lastPlayedHand.cards.map(cardLabel).join("  ")}
              </p>
            </div>
          ) : (
            <p className="text-sm italic text-slate-500">
              Table clear — {state.seats.find((s) => s.id === extras.leadPlayerId)?.name} leads
            </p>
          )}
        </div>
      </section>

      {/* Your Hand & Actions */}
      <section className="rounded-lg border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-slate-400">Your Hand</h3>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {humanHand.map((c) => (
            <button
              key={c.id}
              onClick={() => isHumanTurn && toggleSelect(c.id)}
              disabled={!isHumanTurn}
              className={`rounded border px-2 py-1 font-mono text-sm transition-all ${
                selectedIds.has(c.id)
                  ? "-translate-y-2 border-amber-500 bg-amber-500/20 text-amber-200"
                  : "border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500"
              } ${!isHumanTurn ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
            >
              {cardLabel(c)}
            </button>
          ))}
          {humanHand.length === 0 && (
            <p className="text-sm italic text-slate-500">No cards</p>
          )}
        </div>

        {isHumanTurn && (
          <div className="flex gap-2">
            <Button
              variant="primary"
              className="flex-1"
              onClick={handlePlay}
              disabled={selectedIds.size === 0}
            >
              Play ({selectedIds.size})
            </Button>
            <Button variant="secondary" onClick={handlePass} disabled={!canPass}>
              Pass
            </Button>
          </div>
        )}
        {!isHumanTurn && state.phase === "playing" && (
          <p className="text-xs text-slate-500">
            {state.turn?.aiThinking
              ? "AI is thinking…"
              : `Waiting for ${state.seats.find((s) => s.id === activeId)?.name ?? "next player"}…`}
          </p>
        )}
      </section>

      {/* AI Mind — BT trace */}
      {lastAILog && (
        <section className="rounded-lg border border-violet-900/50 bg-violet-950/30 p-4">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-violet-300">
            AI Mind ({state.seats.find((s) => s.id === lastAILog.playerId)?.name})
          </h3>
          <p className="mb-2 text-xs text-violet-200">
            <span className="font-bold">Reason: </span>
            {lastAILog.details?.reason as string}
          </p>
          {aiTrace && aiTrace.length > 0 && (
            <div className="max-h-28 overflow-y-auto rounded bg-black/30 p-2 font-mono text-[10px] text-violet-300">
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

      {/* Action Log */}
      <section className="flex min-h-0 flex-1 flex-col rounded-lg border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-slate-400">Log</h3>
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
                      : entry.level === "ai"
                        ? "bg-violet-900/20 text-violet-300"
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
