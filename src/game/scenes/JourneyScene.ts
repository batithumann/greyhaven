import Phaser from "phaser";
import type { TownSnapshot } from "../../app/App";
import { inventoryToList } from "../../domain/inventory";
import { arrivalMinute, type RailwayRoute } from "../../domain/railway";
import { formatClock } from "../../domain/worldClock";
import type { GameSession } from "../GameSession";
import { ITEM_LABELS } from "../itemLabels";

const JOURNEY_MS = 6500;

export class JourneyScene extends Phaser.Scene {
  private hills?: Phaser.GameObjects.TileSprite;

  constructor() {
    super("JourneyScene");
  }

  private get session(): GameSession {
    return this.registry.get("session");
  }

  create() {
    const trip = this.session.trip;
    if (trip?.phase !== "traveling") {
      this.scene.start("TownScene");
      return;
    }

    this.cameras.main.setScroll(0, 0);
    this.cameras.main.stopFollow();
    this.showTravel(trip.route, trip.departureMinute);
  }

  update(_time: number, delta: number) {
    if (this.hills) this.hills.tilePositionX += delta * 0.04;
  }

  private showTravel(route: RailwayRoute, departureMinute: number) {
    const train = this.drawCountryside();
    this.publish(
      `Arriving in ${route.destination} at ${formatClock(arrivalMinute(route, departureMinute))}.`,
      "On the train",
    );

    this.tweens.add({
      targets: train,
      x: 364,
      duration: JOURNEY_MS,
      onComplete: () => {
        if (this.session.arrive()) this.scene.start("TownScene", { arrivingByTrain: true });
      },
    });
  }

  private drawCountryside() {
    this.add.rectangle(160, 100, 320, 200, 0x6b8aa0);
    this.add.rectangle(160, 70, 320, 40, 0x7f9aaa);
    this.hills = this.add.tileSprite(160, 118, 320, 36, this.hillTexture()).setDepth(1);
    this.add.rectangle(160, 148, 320, 24, 0x627b61).setDepth(2);
    this.add.rectangle(160, 168, 320, 28, 0x4a5a4f).setDepth(2);
    this.add.rectangle(160, 182, 320, 8, 0x344b42).setDepth(3);
    this.add.rectangle(160, 190, 320, 4, 0x9a9678).setDepth(3);

    const body = this.add.graphics();
    body.fillStyle(0x344b42).fillRect(-42, -8, 84, 16);
    body.fillStyle(0x465b50).fillRect(-40, -6, 50, 12);
    body.fillStyle(0x82694f).fillRect(12, -6, 28, 12);
    body.fillStyle(0xe1d5ab);
    for (const windowX of [-34, -22, -10, 2, 18]) {
      body.fillRect(windowX, -3, 6, 5);
    }
    body.fillStyle(0xe3c76b).fillRect(38, -3, 3, 6);
    return this.add.container(-44, 176, [body]).setDepth(4);
  }

  private hillTexture(): string {
    const key = "journey-hills";
    if (!this.textures.exists(key)) {
      const g = this.add.graphics();
      g.fillStyle(0x465b50);
      g.fillRect(0, 18, 64, 18);
      g.fillStyle(0x3d5348);
      g.fillTriangle(0, 18, 20, 0, 40, 18);
      g.fillTriangle(28, 18, 48, 4, 64, 18);
      g.generateTexture(key, 64, 36);
      g.destroy();
    }
    return key;
  }

  private publish(message: string, leadTitle: string) {
    const trip = this.session.trip;
    const report: (snapshot: TownSnapshot) => void = this.registry.get("report");
    report({
      message,
      dialogue: null,
      ticketOffice: null,
      infoOffice: null,
      townId: this.session.townId,
      notebook: this.session.notebook,
      inventory: inventoryToList(this.session.inventory, ITEM_LABELS),
      placeName: trip ? `To ${trip.route.destination}` : "Railway",
      placeEyebrow: trip ? `${trip.route.origin.toUpperCase()} LINE` : "RAILWAY",
      leadTitle,
    });
  }
}
