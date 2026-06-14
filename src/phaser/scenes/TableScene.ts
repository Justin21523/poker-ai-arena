import Phaser from "phaser";
import { TableBackground } from "../objects/TableBackground";
import { CardSprite, CARD_WIDTH } from "../objects/CardSprite";
import { phaserEvents, PHASER_EVENTS } from "../events";
import type { GameState } from "@/types/game";
import { getOldMaidExtras } from "@/games/old-maid";
import { logger } from "@/utils/logger";

/**
 * Phase 3 TableScene: still renders the sample fan of cards from Batch 2,
 * but now subscribes to game state changes and logs Old Maid events.
 * Full state-driven card rendering arrives in Batch 5.
 */
export class TableScene extends Phaser.Scene {
  private tableBg!: TableBackground;
  private cardSprites: CardSprite[] = [];
  private statusText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: "TableScene" });
  }

  create() {
    const { width, height } = this.scale;
    this.tableBg = new TableBackground(this, width, height);
    this.spawnDummyFan(width / 2, height / 2);

    this.statusText = this.add
      .text(24, 24, "Old Maid — engine connected", {
        fontSize: "14px",
        color: "#f1f5f9",
        fontFamily: "monospace",
        backgroundColor: "#00000080",
        padding: { x: 8, y: 4 },
      })
      .setDepth(100);

    phaserEvents.on(PHASER_EVENTS.GAME_STATE_UPDATED, this.onStateUpdated, this);
    this.scale.on("resize", this.handleResize, this);

    phaserEvents.emit(PHASER_EVENTS.SCENE_READY, "TableScene");
  }

  private spawnDummyFan(cx: number, cy: number) {
    // Decorative fan of 5 cards to prove rendering works.
    const demo = [
      { suit: "spades" as const, rank: 1 as const },
      { suit: "hearts" as const, rank: 13 as const },
      { suit: "diamonds" as const, rank: 12 as const },
      { suit: "clubs" as const, rank: 11 as const },
      { suit: "joker" as const, rank: 0 as const },
    ];
    const spacing = CARD_WIDTH * 0.7;
    const startX = cx - (spacing * (demo.length - 1)) / 2;

    demo.forEach((c, i) => {
      const sprite = new CardSprite(this, startX + i * spacing, cy);
      const card = {
        id: `demo-${i}`,
        suit: c.suit as "spades" | "hearts" | "diamonds" | "clubs" | "joker",
        rank: c.rank as 0 | 1 | 11 | 12 | 13,
        jokerColor: c.suit === "joker" ? ("red" as const) : undefined,
      };
      sprite.setCard(card as never, true);
      sprite.setAngle(Phaser.Math.Between(-8, 8));
      sprite.setAlpha(0.55);
      sprite.on("pointerover", () => {
        this.tweens.add({ targets: sprite, y: sprite.y - 16, duration: 100 });
      });
      sprite.on("pointerout", () => {
        this.tweens.add({ targets: sprite, y: sprite.y + 16, duration: 100 });
      });
      this.cardSprites.push(sprite);
    });
  }

  private onStateUpdated = (payload: unknown) => {
    // React-side debug flags sync.
    if (payload && typeof payload === "object") {
      logger.debug("[TableScene] state flags updated", payload);
    }
  };

  /** Hook for React to push full GameState into Phaser (used by Batch 5). */
  public syncGameState(state: GameState) {
    const extras = getOldMaidExtras(state.extras);
    const turnInfo = state.turn
      ? `Turn #${state.turn.turnNumber} · ${state.turn.activePlayerId}`
      : state.phase;
    this.statusText.setText(
      `Old Maid · ${state.phase} · ${turnInfo}` +
        (extras?.lastDrawnCardId ? ` · drew ${extras.lastDrawnCardId.slice(0, 8)}` : ""),
    );
  }

  private handleResize(gameSize: Phaser.Structs.Size) {
    const { width, height } = gameSize;
    this.tableBg.destroy();
    this.tableBg = new TableBackground(this, width, height);
  }

  shutdown() {
    phaserEvents.off(PHASER_EVENTS.GAME_STATE_UPDATED, this.onStateUpdated, this);
    this.scale.off("resize", this.handleResize, this);
  }
}