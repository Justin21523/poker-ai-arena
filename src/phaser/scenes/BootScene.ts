import Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
  }

  preload() {
    // No external assets to preload
  }

  create() {
    // GameCanvas decides which scene to start based on the active game mode.
    // BootScene has nothing else to do, so stop itself.
    this.scene.stop();
  }
}