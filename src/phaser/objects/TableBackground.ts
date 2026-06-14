import Phaser from "phaser";

/** Draws the green felt poker table using pure Phaser graphics. */
export class TableBackground extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, width: number, height: number) {
    super(scene, 0, 0);

    // Outer dark border
    const border = scene.add.rectangle(
      width / 2,
      height / 2,
      width,
      height,
      0x0a4a2a // felt-dark
    );
    
    // Inner felt
    const padding = 40;
    const felt = scene.add.rectangle(
      width / 2,
      height / 2,
      width - padding * 2,
      height - padding * 2,
      0x0f6a3d // felt
    );
    
    // Subtle inner stroke
    const stroke = scene.add.rectangle(
      width / 2,
      height / 2,
      width - padding * 2,
      height - padding * 2
    ).setStrokeStyle(4, 0x18874d); // felt-light

    this.add([border, felt, stroke]);
    scene.add.existing(this);
  }
}