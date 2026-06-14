import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";
import { OldMaidScene } from "./scenes/OldMaidScene";
import { BigTwoScene } from "./scenes/BigTwoScene";

export const createPhaserConfig = (parent: string): Phaser.Types.Core.GameConfig => ({
  type: Phaser.AUTO,
  parent,
  width: 1024,
  height: 600,
  backgroundColor: "#020617",
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, OldMaidScene, BigTwoScene],
  render: {
    pixelArt: false,
    antialias: true,
  },
});