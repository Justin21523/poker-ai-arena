import Phaser from "phaser";
import { TableBackground } from "../objects/TableBackground";
import { CardSprite, CARD_WIDTH, CARD_HEIGHT } from "../objects/CardSprite";
import { phaserEvents, PHASER_EVENTS } from "../events";
import type { GameState } from "@/types/game";
import type { Card, CardId } from "@/types/cards";
import { getBigTwoExtras } from "@/games/big-two/state";

interface CardTarget {
  x: number;
  y: number;
  angle: number;
  faceUp: boolean;
  depth: number;
  scale: number;
}

interface PileLayer {
  ids: CardId[];
  angles: number[]; // pre-baked so cards don't jitter each frame
}

const TABLE_SCALE  = 0.88;
const HAND_SCALE_H = 0.68;
const HAND_SCALE_V = 0.58;
// Maximum pile layers to keep visible (older ones are destroyed)
const MAX_PILE_LAYERS = 10;

export class BigTwoScene extends Phaser.Scene {
  private tableBg!: TableBackground;
  private felt!: Phaser.GameObjects.Graphics;

  // Single sprite map for ALL cards (hand + top + pile)
  private cardSprites = new Map<CardId, CardSprite>();

  // History of played hands (oldest first) – drives the stacked-pile visual
  private pileHistory: PileLayer[] = [];

  private tableInfoText: Phaser.GameObjects.Text | null = null;
  private playerLabels = new Map<string, Phaser.GameObjects.Text>();
  private turnText!: Phaser.GameObjects.Text;

  private state: GameState | null = null;
  private hasDealt = false;
  private prevPlayedIds = new Set<CardId>();
  private prevPassCount = 0;
  private prevActiveId: string | null = null;

  constructor() {
    super({ key: "BigTwoScene" });
  }

  create() {
    const { width, height } = this.scale;
    this.tableBg = new TableBackground(this, width, height);

    this.felt = this.add.graphics();
    this.drawFelt(width, height);

    this.turnText = this.add
      .text(width / 2, height / 2 + 90, "", {
        fontSize: "13px",
        color: "#fbbf24",
        fontFamily: "monospace",
        backgroundColor: "#00000099",
        padding: { x: 8, y: 4 },
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(250);

    this.scale.on("resize", this.handleResize, this);
    phaserEvents.emit(PHASER_EVENTS.SCENE_READY, "BigTwoScene");
  }

  // ── Public ────────────────────────────────────────────────────────────────

  public syncState(newState: GameState) {
    this.state = newState;
    const extras = getBigTwoExtras(newState.extras);
    if (!extras) return;

    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height / 2 - 15;

    // ── 1. Detect animation events ─────────────────────────────────────────

    const newPlayedIds = new Set<CardId>(
      extras.lastPlayedHand?.cards.map((c) => c.id) ?? [],
    );
    const justPlayed = new Set(
      [...newPlayedIds].filter((id) => !this.prevPlayedIds.has(id)),
    );
    const tableCleared = this.prevPlayedIds.size > 0 && newPlayedIds.size === 0;
    const justPassed   = extras.passCount > this.prevPassCount;

    // ── 2. Update pile history ─────────────────────────────────────────────

    // When new cards arrive on the table, the previous top becomes a pile layer
    if (justPlayed.size > 0 && this.prevPlayedIds.size > 0) {
      const ids = [...this.prevPlayedIds];
      const angles = ids.map(() => Phaser.Math.Between(-14, 14));
      this.pileHistory.push({ ids, angles });
      // Drop oldest layer if pile is getting too deep
      if (this.pileHistory.length > MAX_PILE_LAYERS) {
        const dropped = this.pileHistory.shift()!;
        for (const id of dropped.ids) {
          const s = this.cardSprites.get(id);
          if (s) { s.destroy(); this.cardSprites.delete(id); }
        }
      }
    }

    // Collect ALL table-card IDs (pile + current top) before a possible reset,
    // so the scatter animation can target them.
    const allTableIds = new Set<CardId>([
      ...this.prevPlayedIds,
      ...this.pileHistory.flatMap((l) => l.ids),
    ]);

    if (tableCleared) {
      this.pileHistory = [];
    }

    // ── 3. Build target positions for every visible card ───────────────────

    const allTargets = new Map<CardId, CardTarget>();

    // Player hands
    for (const seat of newState.seats) {
      const hand = newState.hands[seat.id];
      if (!hand || hand.cards.length === 0) continue;
      const seatPos    = this.getSeatPosition(seat.seatIndex, newState.seats.length);
      const isHuman    = seat.kind === "human";
      const isHoriz    = seat.seatIndex === 0 || seat.seatIndex === 2;
      this.calcHandLayout(hand.cards, seatPos, isHuman, isHoriz).forEach(
        (t, id) => allTargets.set(id, t),
      );
    }

    // Pile layers (oldest first → pushed furthest back)
    const totalPileLayers = this.pileHistory.length;
    for (let li = 0; li < totalPileLayers; li++) {
      const layer = this.pileHistory[li]!;
      const depthFromTop = totalPileLayers - li;       // 1 = directly under top
      const ox = depthFromTop * 5;                     // offset right
      const oy = -depthFromTop * 4;                    // offset up slightly
      const scale = Math.max(0.42, TABLE_SCALE - depthFromTop * 0.022);
      const baseDepth = 45 - depthFromTop * 4;
      const gap = Math.min(CARD_WIDTH * scale * 0.55, 130 / Math.max(1, layer.ids.length));
      const totalW = gap * (layer.ids.length - 1);

      layer.ids.forEach((id, i) => {
        allTargets.set(id, {
          x: cx + ox - totalW / 2 + i * gap,
          y: cy + oy,
          angle: layer.angles[i] ?? 0,
          faceUp: true,
          depth: baseDepth + i,
          scale,
        });
      });
    }

    // Current top hand (last played)
    if (extras.lastPlayedHand?.cards.length) {
      const cards = extras.lastPlayedHand.cards;
      const gap   = Math.min(CARD_WIDTH * TABLE_SCALE + 4, 340 / Math.max(1, cards.length));
      const startX = cx - (gap * (cards.length - 1)) / 2;
      cards.forEach((card, i) => {
        allTargets.set(card.id, {
          x: startX + i * gap,
          y: cy,
          angle: 0,
          faceUp: true,
          depth: 50 + i,
          scale: TABLE_SCALE,
        });
      });
    }

    // ── 4. Reconcile sprites ───────────────────────────────────────────────

    for (const [id, sprite] of this.cardSprites.entries()) {
      if (!allTargets.has(id)) {
        const wasTable = allTableIds.has(id);
        this.tweens.add({
          targets: sprite,
          alpha: 0,
          x: wasTable && tableCleared ? sprite.x + Phaser.Math.Between(-120, 120) : sprite.x,
          y: wasTable && tableCleared ? sprite.y + 60 : sprite.y,
          scaleX: 0.35,
          scaleY: 0.35,
          duration: wasTable ? 340 : 220,
          ease: tableCleared ? "Cubic.easeIn" : "Linear",
          onComplete: () => {
            sprite.destroy();
            this.cardSprites.delete(id);
          },
        });
      }
    }

    // ── 5. Add / update sprites ────────────────────────────────────────────

    const isInitialDeal = !this.hasDealt && allTargets.size > 0;
    let dealDelay = 0;

    allTargets.forEach((target, id) => {
      let sprite = this.cardSprites.get(id);
      const isNew = !sprite;

      if (!sprite) {
        sprite = new CardSprite(this, cx, cy);
        const cardData = this.findCard(id, newState);
        if (cardData) sprite.setCard(cardData, isInitialDeal ? false : target.faceUp);
        sprite.setAlpha(0);
        sprite.setScale(target.scale);
        this.cardSprites.set(id, sprite);
      }

      // ── Face-up management ────────────────────────────────────────────────
      if (!isInitialDeal) {
        if (justPlayed.has(id)) {
          sprite.showFace(true);          // instant reveal as card flies in
        } else if (sprite.isFaceUp !== target.faceUp) {
          sprite.flipCard(target.faceUp);
        }
      }

      sprite.setDepth(target.depth);
      sprite.disableInteractive();

      // ── Choose tween style ────────────────────────────────────────────────
      if (isInitialDeal) {
        // Staggered deal: fly from centre deck
        this.tweens.add({
          targets: sprite,
          x: target.x, y: target.y,
          scaleX: target.scale, scaleY: target.scale,
          angle: target.angle, alpha: 1,
          duration: 380, delay: dealDelay,
          ease: "Cubic.easeOut",
          onComplete: () => {
            if (target.faceUp && sprite && !sprite.isFaceUp) sprite.flipCard(true);
          },
        });
        dealDelay += 18;

      } else if (justPlayed.has(id)) {
        // Play animation: snappy arc to centre
        this.tweens.add({
          targets: sprite,
          x: target.x, y: target.y,
          angle: 0, scaleX: TABLE_SCALE, scaleY: TABLE_SCALE,
          alpha: 1, duration: 420, ease: "Back.easeOut",
        });

      } else if (isNew) {
        // Newly spawned pile/hand card: fade + slide in
        this.tweens.add({ targets: sprite, alpha: 1, duration: 200 });
        this.tweens.add({
          targets: sprite,
          x: target.x, y: target.y,
          angle: target.angle, scaleX: target.scale, scaleY: target.scale,
          duration: 300, ease: "Cubic.easeOut",
        });

      } else {
        // Normal reposition (hand reshuffle, pile settling)
        this.tweens.add({
          targets: sprite,
          x: target.x, y: target.y,
          angle: target.angle, scaleX: target.scale, scaleY: target.scale,
          duration: 320, ease: "Cubic.easeOut",
        });
      }
    });

    if (isInitialDeal) this.hasDealt = true;

    // ── 6. Pass popup ──────────────────────────────────────────────────────
    if (justPassed && this.prevActiveId) {
      const s = newState.seats.find((s) => s.id === this.prevActiveId);
      if (s) {
        const p = this.getSeatPosition(s.seatIndex, newState.seats.length);
        this.spawnFloatText("PASS", p.x, p.y - 30, "#94a3b8");
      }
    }

    // ── 7. Player labels ───────────────────────────────────────────────────
    for (const seat of newState.seats) {
      const handLen = newState.hands[seat.id]?.cards.length ?? 0;
      const pos = this.getSeatPosition(seat.seatIndex, newState.seats.length);
      this.setPlayerLabel(
        seat.id, seat.name, handLen, pos,
        newState.turn?.activePlayerId === seat.id,
      );
    }

    // ── 8. Center info label ───────────────────────────────────────────────
    this.updateTableInfo(extras, newState);

    // ── 9. Turn text ───────────────────────────────────────────────────────
    const active = newState.seats.find((s) => s.id === newState.turn?.activePlayerId);
    if (newState.phase === "ended" || newState.phase === "finished") {
      const names = newState.winners
        .map((id) => newState.seats.find((s) => s.id === id)?.name ?? id)
        .join(", ");
      this.turnText.setText(names ? `${names} wins!` : "Game Over!");
    } else if (active) {
      this.turnText.setText(
        `${active.name}'s turn${active.kind === "human" ? " ← YOUR TURN" : ""}`,
      );
    } else {
      this.turnText.setText("");
    }
    this.turnText.setPosition(cx, cy + 105);

    // ── 10. Save frame state ───────────────────────────────────────────────
    this.prevPlayedIds  = newPlayedIds;
    this.prevPassCount  = extras.passCount;
    this.prevActiveId   = newState.turn?.activePlayerId ?? null;
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private updateTableInfo(
    extras: NonNullable<ReturnType<typeof getBigTwoExtras>>,
    state: GameState,
  ) {
    if (this.tableInfoText) { this.tableInfoText.destroy(); this.tableInfoText = null; }

    const { width, height } = this.scale;
    const cx = width / 2, cy = height / 2 - 15;

    if (extras.lastPlayedHand) {
      const player  = state.seats.find((s) => s.id === extras.lastPlayerId);
      const type    = extras.lastPlayedHand.type.replace(/_/g, " ").toUpperCase();
      const label   = player ? `${player.name}: ${type}` : type;
      const labelY  = cy - CARD_HEIGHT * TABLE_SCALE * 0.5 - 18;

      this.tableInfoText = this.add
        .text(cx, labelY, label, {
          fontSize: "13px", color: "#fbbf24", fontFamily: "monospace",
          backgroundColor: "#00000099", padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5).setDepth(300);
    } else {
      const lead = state.seats.find((s) => s.id === extras.leadPlayerId);
      const msg  = lead ? `Table clear — ${lead.name} leads` : "Table clear";
      this.tableInfoText = this.add
        .text(cx, cy, msg, {
          fontSize: "14px", color: "#475569", fontFamily: "monospace",
          backgroundColor: "#00000070", padding: { x: 10, y: 5 },
        })
        .setOrigin(0.5).setDepth(150);
    }
  }

  private spawnFloatText(msg: string, x: number, y: number, color: string) {
    const t = this.add
      .text(x, y, msg, {
        fontSize: "22px", fontStyle: "bold", color,
        fontFamily: "monospace", stroke: "#000000", strokeThickness: 3,
      })
      .setOrigin(0.5).setDepth(400);

    this.tweens.add({
      targets: t, y: y - 55, alpha: 0, duration: 900,
      ease: "Cubic.easeOut", onComplete: () => t.destroy(),
    });
  }

  private getSeatPosition(seatIndex: number, totalSeats: number): { x: number; y: number } {
    const { width, height } = this.scale;
    if (totalSeats === 4) {
      switch (seatIndex) {
        case 0: return { x: width / 2,      y: height - 85 };
        case 1: return { x: 85,              y: height / 2 - 20 };
        case 2: return { x: width / 2,      y: 75 };
        case 3: return { x: width - 85,     y: height / 2 - 20 };
        default: break;
      }
    }
    const a = (seatIndex / totalSeats) * Math.PI * 2 - Math.PI / 2;
    return { x: width / 2 + Math.cos(a) * width * 0.38,
             y: height / 2 + Math.sin(a) * height * 0.38 };
  }

  private calcHandLayout(
    cards: Card[], seatPos: { x: number; y: number },
    faceUp: boolean, isHorizontal: boolean,
  ): Map<CardId, CardTarget> {
    const targets = new Map<CardId, CardTarget>();
    const count   = cards.length;
    if (count === 0) return targets;

    const { width } = this.scale;
    const isLeft = seatPos.x < width * 0.25;

    if (isHorizontal) {
      const sp = Math.min(CARD_WIDTH * HAND_SCALE_H * 0.82, 460 / Math.max(1, count));
      const startX = seatPos.x - sp * (count - 1) / 2;
      cards.forEach((card, i) => targets.set(card.id, {
        x: startX + i * sp, y: seatPos.y, angle: 0,
        faceUp, depth: 10 + i, scale: HAND_SCALE_H,
      }));
    } else {
      const sp = Math.min(CARD_HEIGHT * HAND_SCALE_V * 0.48, 260 / Math.max(1, count));
      const startY = seatPos.y - sp * (count - 1) / 2;
      cards.forEach((card, i) => targets.set(card.id, {
        x: seatPos.x, y: startY + i * sp,
        angle: isLeft ? 90 : -90,
        faceUp, depth: 10 + i, scale: HAND_SCALE_V,
      }));
    }
    return targets;
  }

  private setPlayerLabel(
    id: string, name: string, count: number,
    pos: { x: number; y: number }, isActive: boolean,
  ) {
    const { width, height } = this.scale;
    let lx = pos.x, ly = pos.y;
    if (pos.y < height * 0.25)      ly = pos.y + 28;
    else if (pos.y > height * 0.75) ly = pos.y - 44;
    else if (pos.x < width * 0.25)  lx = pos.x + 66;
    else if (pos.x > width * 0.75)  lx = pos.x - 66;

    const text  = `${name}  [${count}]`;
    const color = isActive ? "#fbbf24" : "#94a3b8";
    const ex    = this.playerLabels.get(id);

    if (ex) {
      ex.setText(text).setColor(color).setPosition(lx, ly);
    } else {
      const t = this.add
        .text(lx, ly, text, {
          fontSize: "13px", color, fontFamily: "monospace",
          backgroundColor: "#00000090", padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5).setDepth(200);
      this.playerLabels.set(id, t);
    }
  }

  private findCard(cardId: CardId, state: GameState): Card | undefined {
    for (const seat of state.seats) {
      const found = state.hands[seat.id]?.cards.find((c) => c.id === cardId);
      if (found) return found;
    }
    const extras = getBigTwoExtras(state.extras);
    return extras?.lastPlayedHand?.cards.find((c) => c.id === cardId);
  }

  private drawFelt(width: number, height: number) {
    this.felt.clear();
    this.felt.fillStyle(0x14532d, 0.55);
    this.felt.fillEllipse(width / 2, height / 2, width * 0.62, height * 0.74);
    this.felt.setDepth(1);
  }

  private handleResize(gameSize: Phaser.Structs.Size) {
    const { width, height } = gameSize;
    this.tableBg.destroy();
    this.tableBg = new TableBackground(this, width, height);
    this.drawFelt(width, height);
    if (this.state) this.syncState(this.state);
  }

  shutdown() {
    this.scale.off("resize", this.handleResize, this);
    for (const t of this.playerLabels.values()) t.destroy();
    this.playerLabels.clear();
    if (this.tableInfoText) { this.tableInfoText.destroy(); this.tableInfoText = null; }
    for (const s of this.cardSprites.values()) s.destroy();
    this.cardSprites.clear();
    this.pileHistory   = [];
    this.hasDealt      = false;
    this.prevPlayedIds = new Set();
    this.prevPassCount = 0;
    this.prevActiveId  = null;
  }
}
