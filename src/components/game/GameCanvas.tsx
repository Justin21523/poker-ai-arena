import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { createPhaserConfig } from "@/phaser/config";
import { phaserEvents, PHASER_EVENTS } from "@/phaser/events";
import { useGameStore } from "@/store/gameStore";
import { useDebugStore } from "@/store/debugStore";
import type { OldMaidDrawAction } from "@/games/old-maid/rules";
import type { GameState } from "@/types/game";

interface SyncableScene extends Phaser.Scene {
  syncState?: (state: GameState, options?: { revealAllCards: boolean }) => void;
}

function targetSceneKey(modeId: string | undefined) {
  return modeId === "big-two" ? "BigTwoScene" : "OldMaidScene";
}

function syncScene(
  game: Phaser.Game,
  gs: GameState,
  revealAllCards: boolean,
) {
  const key = targetSceneKey(gs.modeId);
  const scene = game.scene.getScene(key) as SyncableScene;
  if (!scene?.syncState) return;
  if (key === "BigTwoScene") {
    scene.syncState(gs);
  } else {
    scene.syncState(gs, { revealAllCards });
  }
}

export function GameCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const gameState = useGameStore((s) => s.gameState);
  const submitAction = useGameStore((s) => s.submitAction);
  const revealAllCards = useDebugStore((s) => s.revealAllCards);

  // Refs so the SCENE_READY callback always captures the latest values
  // without needing to re-register the listener every render.
  const gameStateRef = useRef(gameState);
  const revealAllRef = useRef(revealAllCards);
  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);
  useEffect(() => { revealAllRef.current = revealAllCards; }, [revealAllCards]);

  // 1. Initialize Phaser once.
  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;
    gameRef.current = new Phaser.Game(createPhaserConfig(containerRef.current.id));
    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  // 2. Persistent SCENE_READY listener — syncs state the moment a new scene
  //    finishes create(). This handles the race where the effect in step 3
  //    starts a scene before create() has run.
  useEffect(() => {
    const handleReady = (key: string) => {
      const gs = gameStateRef.current;
      if (!gs || !gameRef.current) return;
      if (key !== targetSceneKey(gs.modeId)) return;
      syncScene(gameRef.current, gs, revealAllRef.current);
    };

    phaserEvents.on(PHASER_EVENTS.SCENE_READY, handleReady);
    return () => {
      phaserEvents.off(PHASER_EVENTS.SCENE_READY, handleReady);
    };
  }, []); // intentionally empty — uses refs for latest values

  // 3. On every state change: ensure the right scene is running, then sync.
  useEffect(() => {
    if (!gameState || !gameRef.current) return;

    const target = targetSceneKey(gameState.modeId);
    const other = gameState.modeId === "big-two" ? "OldMaidScene" : "BigTwoScene";

    // Stop the other game scene if it happens to be running.
    if (gameRef.current.scene.isActive(other)) {
      gameRef.current.scene.stop(other);
    }

    if (gameRef.current.scene.isActive(target)) {
      // Scene already running — sync directly.
      syncScene(gameRef.current, gameState, revealAllCards);
    } else {
      // Scene not yet started — start it.
      // SCENE_READY (effect 2) will call syncScene once create() completes.
      gameRef.current.scene.start(target);
    }
  }, [gameState, revealAllCards]);

  // 4. Human draw action (Old Maid).
  useEffect(() => {
    const humanPlayerId = gameState?.seats.find((s) => s.kind === "human")?.id;

    const handleHumanDraw = (payload: { fromPlayerId: string; cardIndex: number }) => {
      if (!humanPlayerId) return;
      const action: OldMaidDrawAction = {
        type: "draw",
        playerId: humanPlayerId,
        payload: {
          fromPlayerId: payload.fromPlayerId,
          cardIndex: payload.cardIndex,
        },
      };
      submitAction(action);
    };

    phaserEvents.on(PHASER_EVENTS.HUMAN_DRAW, handleHumanDraw);
    return () => {
      phaserEvents.off(PHASER_EVENTS.HUMAN_DRAW, handleHumanDraw);
    };
  }, [gameState, submitAction]);

  // 5. Forward debug flags to Phaser.
  useEffect(() => {
    phaserEvents.emit(PHASER_EVENTS.GAME_STATE_UPDATED, { revealAllCards });
  }, [revealAllCards]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-2xl">
      <div id="phaser-container" ref={containerRef} className="h-full w-full" />
    </div>
  );
}
