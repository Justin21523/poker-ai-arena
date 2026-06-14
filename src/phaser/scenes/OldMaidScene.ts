import Phaser from "phaser";
import { TableBackground } from "../objects/TableBackground";
import { CardSprite } from "../objects/CardSprite";
import { phaserEvents, PHASER_EVENTS } from "../events";
import type { GameState } from "@/types/game";
import type { Card, CardId } from "@/types/cards";
import { getOldMaidExtras } from "@/games/old-maid";

interface CardTarget {
  x: number;
  y: number;
  angle: number;
  faceUp: boolean;
  depth: number;
  interactive: boolean;
  cardIndex?: number;
}

export class OldMaidScene extends Phaser.Scene {
  private tableBg!: TableBackground;
  private cardSprites = new Map<CardId, CardSprite>();
  private state: GameState | null = null;
  private discardPilePos = { x: 0, y: 0 };

  constructor() {
    super({ key: "OldMaidScene" });
  }

  create() {
    const { width, height } = this.scale;
    this.tableBg = new TableBackground(this, width, height);
    this.discardPilePos = { x: width / 2, y: height / 2 };
    
    this.scale.on("resize", this.handleResize, this);
    phaserEvents.emit(PHASER_EVENTS.SCENE_READY, "OldMaidScene");
  }

  /** Called by React whenever Zustand game state changes. */
  public syncState(newState: GameState, debugFlags?: { revealAllCards?: boolean }) {
    this.state = newState;
    const revealAll = debugFlags?.revealAllCards ?? false;
    const extras = getOldMaidExtras(newState.extras);
    const humanId = newState.seats.find((s) => s.kind === "human")?.id;
    const isHumanTurn = newState.turn?.activePlayerId === humanId && newState.phase === "playing";
    const offererId = extras?.offererId;

    const allTargets = new Map<CardId, CardTarget>();

    // 1. Calculate targets for all hands
    for (const seat of newState.seats) {
      const hand = newState.hands[seat.id];
      if (!hand) continue;
      
      const seatPos = this.getSeatPosition(seat.seatIndex, newState.seats.length);
      const isHuman = seat.kind === "human";
      const isOfferer = seat.id === offererId;
      
      // Cards are face up for human, OR if revealAll (X-Ray) is true
      const faceUp = isHuman || revealAll; 
      
      const layout = this.calculateHandLayout(
        hand.cards, 
        seatPos, 
        faceUp, 
        isOfferer && isHumanTurn && !revealAll // Disable interaction if X-ray is on to prevent cheating clicks
      );
      
      layout.forEach((target, cardId) => allTargets.set(cardId, target));
    }

    // 2. Calculate targets for discard pile
    const discarded = newState.piles["discarded"] || [];
    discarded.forEach((card, i) => {
      allTargets.set(card.id, {
        x: this.discardPilePos.x + (i % 5) * 2 - 5,
        y: this.discardPilePos.y + Math.floor(i / 5) * 2 - 5,
        angle: Phaser.Math.Between(-20, 20),
        faceUp: true,
        depth: 5,
        interactive: false,
      });
    });

    // 3. Reconcile: Remove cards no longer in state
    for (const [id, sprite] of this.cardSprites.entries()) {
      if (!allTargets.has(id)) {
        this.tweens.add({
          targets: sprite,
          alpha: 0,
          scale: 0.5,
          duration: 300,
          onComplete: () => {
            sprite.destroy();
            this.cardSprites.delete(id);
          },
        });
      }
    }

    // 4. Reconcile: Add or update cards
    allTargets.forEach((target, id) => {
      let sprite = this.cardSprites.get(id);
      
      if (!sprite) {
        sprite = new CardSprite(this, this.scale.width / 2, this.scale.height / 2);
        const cardData = this.findCardInState(id, newState);
        if (cardData) sprite.setCard(cardData, target.faceUp);
        sprite.setAlpha(0);
        this.tweens.add({ targets: sprite, alpha: 1, duration: 300 });
        this.cardSprites.set(id, sprite);
      } else {
        if (sprite.isFaceUp !== target.faceUp) {
          sprite.flipCard(target.faceUp);
        }
      }

      this.tweens.add({
        targets: sprite,
        x: target.x,
        y: target.y,
        angle: target.angle,
        depth: target.depth,
        duration: 400,
        ease: "Cubic.easeOut",
      });

      if (target.interactive) {
        sprite.setData("cardIndex", target.cardIndex);
        sprite.setData("ownerId", offererId);
        sprite.setInteractive({ useHandCursor: true });
        
        sprite.removeAllListeners("pointerdown");
        sprite.removeAllListeners("pointerover");
        sprite.removeAllListeners("pointerout");
        
        sprite.on("pointerover", () => {
          this.tweens.add({ targets: sprite, y: target.y - 20, duration: 100 });
        });
        sprite.on("pointerout", () => {
          this.tweens.add({ targets: sprite, y: target.y, duration: 100 });
        });
        sprite.on("pointerdown", () => {
          const idx = sprite.getData("cardIndex");
          const ownerId = sprite.getData("ownerId");
          phaserEvents.emit(PHASER_EVENTS.HUMAN_DRAW, { 
            fromPlayerId: ownerId, 
            cardIndex: idx 
          });
          sprite.disableInteractive();
        });
      } else {
        sprite.disableInteractive();
        sprite.removeAllListeners("pointerdown");
        sprite.removeAllListeners("pointerover");
        sprite.removeAllListeners("pointerout");
      }
    });
  }

  private getSeatPosition(seatIndex: number, totalSeats: number): { x: number; y: number } {
    const { width, height } = this.scale;
    if (totalSeats === 3) {
      if (seatIndex === 0) return { x: width / 2, y: height - 100 }; // Human (Bottom)
      if (seatIndex === 1) return { x: width * 0.25, y: 100 };       // AI 1 (Top Left)
      return { x: width * 0.75, y: 100 };                            // AI 2 (Top Right)
    }
    // Fallback circle distribution
    const angle = (seatIndex / totalSeats) * Math.PI * 2 - Math.PI / 2;
    return {
      x: width / 2 + Math.cos(angle) * (width * 0.35),
      y: height / 2 + Math.sin(angle) * (height * 0.35),
    };
  }

  private calculateHandLayout(
    cards: Card[],
    seatPos: { x: number; y: number },
    faceUp: boolean,
    isInteractive: boolean
  ): Map<CardId, CardTarget> {
    const targets = new Map<CardId, CardTarget>();
    const count = cards.length;
    const maxSpread = 600;
    const cardSpacing = Math.min(40, maxSpread / Math.max(1, count));
    const totalWidth = cardSpacing * (count - 1);
    const startX = seatPos.x - totalWidth / 2;

    const maxFanAngle = 20;
    const fanStep = count > 1 ? (maxFanAngle * 2) / (count - 1) : 0;
    const startAngle = -maxFanAngle;

    cards.forEach((card, i) => {
      const x = startX + i * cardSpacing;
      const y = seatPos.y + Math.abs(i - (count - 1) / 2) * 2; // slight arc
      const angle = count > 1 ? startAngle + i * fanStep : 0;

      targets.set(card.id, {
        x,
        y,
        angle,
        faceUp,
        depth: 10 + i,
        interactive: isInteractive,
        cardIndex: i,
      });
    });
    return targets;
  }

  private findCardInState(cardId: CardId, state: GameState): Card | undefined {
    for (const seat of state.seats) {
      const hand = state.hands[seat.id];
      const found = hand?.cards.find((c) => c.id === cardId);
      if (found) return found;
    }
    for (const pile of Object.values(state.piles)) {
      const found = pile.find((c) => c.id === cardId);
      if (found) return found;
    }
    return undefined;
  }

  private handleResize(gameSize: Phaser.Structs.Size) {
    const { width, height } = gameSize;
    this.tableBg.destroy();
    this.tableBg = new TableBackground(this, width, height);
    this.discardPilePos = { x: width / 2, y: height / 2 };
    if (this.state) this.syncState(this.state); // Re-layout on resize
  }

  shutdown() {
    this.scale.off("resize", this.handleResize, this);
  }
}