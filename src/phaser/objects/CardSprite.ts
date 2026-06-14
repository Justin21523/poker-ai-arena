import Phaser from "phaser";
import type { Card, Suit, Rank } from "@/types/cards";
import { SUIT_GLYPH, RANK_LABEL } from "@/types/cards";

export const CARD_WIDTH = 80;
export const CARD_HEIGHT = 120;
export const CARD_CORNER_RADIUS = 8;

/** A single playing card rendered entirely with Phaser primitives. */
export class CardSprite extends Phaser.GameObjects.Container {
  public cardData: Card | null = null;
  public isFaceUp: boolean = false;
  
  private bg: Phaser.GameObjects.Rectangle;
  private textRank: Phaser.GameObjects.Text;
  private textSuit: Phaser.GameObjects.Text;
  private backPattern: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);

    // Card face background
    this.bg = scene.add.rectangle(
      0, 0, CARD_WIDTH, CARD_HEIGHT, 0xfafaf7, 1
    ).setStrokeStyle(2, 0x94a3b8).setOrigin(0.5);

    // Rank text (top left)
    this.textRank = scene.add.text(-CARD_WIDTH / 2 + 8, -CARD_HEIGHT / 2 + 8, "", {
      fontSize: "20px",
      fontFamily: "monospace",
      color: "#000000",
    }).setOrigin(0, 0);

    // Suit glyph (center)
    this.textSuit = scene.add.text(0, 0, "", {
      fontSize: "36px",
      fontFamily: "sans-serif",
    }).setOrigin(0.5);

    // Card back pattern
    this.backPattern = scene.add.graphics();
    this.drawBackPattern();

    this.add([this.bg, this.textRank, this.textSuit, this.backPattern]);
    
    // Setup interactive hit area
    this.setInteractive(
      new Phaser.Geom.Rectangle(-CARD_WIDTH / 2, -CARD_HEIGHT / 2, CARD_WIDTH, CARD_HEIGHT),
      Phaser.Geom.Rectangle.Contains
    );

    scene.add.existing(this);
  }

  private drawBackPattern() {
    this.backPattern.clear();
    this.backPattern.fillStyle(0x1e3a8a, 1); // card-back blue
    this.backPattern.fillRoundedRect(
      -CARD_WIDTH / 2 + 4, 
      -CARD_HEIGHT / 2 + 4, 
      CARD_WIDTH - 8, 
      CARD_HEIGHT - 8, 
      6
    );
    
    // Crosshatch pattern
    this.backPattern.lineStyle(2, 0x3b82f6, 0.5);
    for (let i = -CARD_WIDTH / 2; i < CARD_WIDTH / 2; i += 10) {
      this.backPattern.lineBetween(i, -CARD_HEIGHT / 2, i + CARD_HEIGHT, CARD_HEIGHT / 2);
      this.backPattern.lineBetween(i, CARD_HEIGHT / 2, i + CARD_HEIGHT, -CARD_HEIGHT / 2);
    }
  }

  public setCard(card: Card | null, faceUp: boolean = true) {
    this.cardData = card;
    this.isFaceUp = faceUp;
    this.updateVisuals();
  }

  private updateVisuals() {
    if (!this.cardData || !this.isFaceUp) {
      this.bg.setVisible(false);
      this.textRank.setVisible(false);
      this.textSuit.setVisible(false);
      this.backPattern.setVisible(true);
    } else {
      this.bg.setVisible(true);
      this.textRank.setVisible(true);
      this.textSuit.setVisible(true);
      this.backPattern.setVisible(false);

      const card = this.cardData;
      if (card.suit === "joker") {
        this.textRank.setText("JOKER");
        this.textRank.setColor(card.jokerColor === "red" ? "#dc2626" : "#0f172a");
        this.textSuit.setText("🃏");
        this.textSuit.setColor(card.jokerColor === "red" ? "#dc2626" : "#0f172a");
      } else {
        const suit = card.suit as Suit;
        const rank = card.rank as Exclude<Rank, 0>;
        const rankStr = RANK_LABEL[rank];
        const suitStr = SUIT_GLYPH[suit];
        const isRed = suit === "hearts" || suit === "diamonds";
        const color = isRed ? "#dc2626" : "#0f172a";
        
        this.textRank.setText(rankStr);
        this.textRank.setColor(color);
        this.textSuit.setText(suitStr);
        this.textSuit.setColor(color);
      }
    }
  }

  public flipCard(faceUp: boolean) {
    if (this.isFaceUp === faceUp) return;

    this.scene.tweens.add({
      targets: this,
      scaleX: 0,
      duration: 150,
      yoyo: true,
      onYoyo: () => {
        this.isFaceUp = faceUp;
        this.updateVisuals();
      },
      onComplete: () => {
        this.scaleX = 1;
      }
    });
  }

  /** Instant face-up/down change without animation — use before motion tweens. */
  public showFace(faceUp: boolean) {
    if (this.isFaceUp === faceUp) return;
    this.isFaceUp = faceUp;
    this.updateVisuals();
  }
}