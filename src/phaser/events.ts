import Phaser from "phaser";

/**
 * Shared event bus for React <-> Phaser communication.
 * React components emit events to trigger Phaser animations/actions.
 * Phaser scenes emit events to update React/Zustand state.
 */
export const phaserEvents = new Phaser.Events.EventEmitter();

export const PHASER_EVENTS = {
  SCENE_READY: "scene:ready",
  CARD_CLICKED: "card:clicked",
  DEAL_CARDS: "deal:cards",
  GAME_STATE_UPDATED: "game:state-updated",
  HUMAN_DRAW: "human:draw", // Emitted by Phaser when human clicks a card
} as const;