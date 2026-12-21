import Phaser from "phaser";
import type { Dialogue, TicketOfficeView, TownSnapshot } from "../../app/App";
import { findFacingTarget, type Facing } from "../../domain/interaction";
import { inventoryToList } from "../../domain/inventory";
import { followUps, type FollowUpId } from "../../domain/mystery";
import {
  issueTicket,
  routeById,
  routesFrom,
  trainApproachProgress,
  trainDepartureProgress,
  type RailwayRoute,
} from "../../domain/railway";
import { formatClock } from "../../domain/worldClock";
import type { GameSession } from "../GameSession";
import { ITEM_LABELS } from "../itemLabels";
import { drawPixelLabel } from "../pixelLabels";
import { getTown, type TownBuilding, type TownLayout } from "../towns";

type Reporter = (snapshot: TownSnapshot) => void;

type Interactable = {
  x: number;
  y: number;
  radius: number;
  kind: "npc" | "board" | "item" | "timetable" | "enemy" | "altar";
  id?: string;
  pickupId?: string;
  label: string;
  text?: string;
  clueId?: TownLayout["boards"][number]["clueId"];
  lockedText?: string;
  followUpId?: FollowUpId;
  routeId?: string;
  gameObject?: Phaser.GameObjects.GameObject;
};

const PLAYER_SPEED = 65;
const DOOR_WIDTH = 12;

const COLORS = {
  grass: 0x849676,
  grassDark: 0x627b61,
  path: 0xb8ae89,
  pathDetail: 0x9a9678,
  wall: 0xd0c49d,
  roof: 0x6d7564,
  roofDark: 0x465b50,
  outline: 0x344b42,
  wood: 0x82694f,
  paper: 0xe1d5ab,
  skin: 0xe4b990,
  gold: 0xe3c76b,
  river: 0x3d5c63,
  riverDark: 0x2a4448,
};

export class TownScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private obstacles!: Phaser.Physics.Arcade.StaticGroup;
  private platformTrains: {
    train: Phaser.GameObjects.Container;
    route: Readonly<RailwayRoute>;
    stopX: number;
    entryX: number;
    exitX: number;
  }[] = [];
  private enemies: { sprite: Phaser.Physics.Arcade.Sprite; target: Interactable; homeX: number; homeY: number }[] = [];
  private altarGlow?: Phaser.GameObjects.Graphics;
  private colors = COLORS;
  private interactables: Interactable[] = [];
  private town!: TownLayout;
  private ticketBuilding?: TownBuilding;
  private infoBuilding?: TownBuilding;
  private facing: Facing = "down";
  private dialogue: Dialogue | null = null;
  private ticketOffice: TicketOfficeView | null = null;
  private ticketDirection = 0;
  private ticketDoorLocked = false;
  private infoOffice: TownSnapshot["infoOffice"] = null;
  private infoDoorLocked = false;
  private interactPressed = false;
  private cancelPressed = false;
  private message = "";

  constructor() {
    super("TownScene");
  }

  private get session(): GameSession {
    return this.registry.get("session");
  }

  private get reporter(): Reporter {
    return this.registry.get("report");
  }

  create(data?: { arrivingByTrain?: boolean }) {
    this.town = getTown(this.session.townId);
    this.colors = { ...COLORS, ...this.town.palette };
    this.ticketBuilding = this.town.buildings.find((building) => building.ticketOffice);
    this.infoBuilding = this.town.buildings.find((building) => building.infoOffice);
    this.interactables = [];
    this.platformTrains = [];
    this.enemies = [];
    this.altarGlow = undefined;
    this.dialogue = null;
    this.ticketOffice = null;
    this.ticketDirection = 0;
    this.ticketDoorLocked = false;
    this.infoOffice = null;
    this.infoDoorLocked = false;
    this.interactPressed = false;
    this.cancelPressed = false;
    this.facing = "down";
    this.message = this.town.welcome;

    this.drawTown();
    this.ensurePlayerTexture();

    this.physics.world.setBounds(0, 0, this.town.width, this.town.height);

    this.obstacles = this.physics.add.staticGroup();
    this.addRailway();
    if (this.town.river) {
      const { y, height } = this.town.river;
      this.addObstacle(this.town.width / 2, y + height / 2, this.town.width, height);
    }

    for (const building of this.town.buildings) {
      this.addBuilding(building.x, building.y, building.width, building.height, building.label);
    }

    for (const tree of this.town.trees) {
      this.addTree(tree.x, tree.y);
    }

    const spawn = data?.arrivingByTrain ? this.town.arrivalSpawn : this.town.spawn;
    this.player = this.physics.add.sprite(spawn.x, spawn.y, "greyhaven-player");

    this.player.setCollideWorldBounds(true);
    this.player.setDepth(10);

    this.player.body?.setSize(10, 7);
    this.player.body?.setOffset(3, 9);

    this.physics.add.collider(this.player, this.obstacles);

    this.cameras.main.setBounds(0, 0, this.town.width, this.town.height);
    this.cameras.main.startFollow(this.player);
    this.cameras.main.setZoom(1);

    for (const person of this.town.people) {
      this.addPerson(person);
    }
    for (const board of this.town.boards) {
      this.addBoard(board);
    }
    for (const timetable of this.town.timetables) {
      this.addTimeTable(timetable.x, timetable.y, timetable.routeId);
    }
    for (const platform of this.town.platforms) {
      this.addPlatform(platform.x, platform.y, platform.routeId);
    }
    for (const item of this.town.items) {
      if (!this.session.hasCollectedItem(item.pickupId ?? item.id)) this.addItem(item);
    }
    if (this.town.altar) this.addAltar(this.town.altar.x, this.town.altar.y);
    if (!this.session.hasClue("ritual-sealed")) {
      for (const enemy of this.town.enemies ?? []) {
        if (!this.session.hasBanishedEnemy(enemy.id)) this.addEnemy(enemy);
      }
    }

    this.input.keyboard?.removeAllKeys(true);
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();

      this.keys = this.input.keyboard.addKeys("W,A,S,D,E,ESC") as Record<
        string,
        Phaser.Input.Keyboard.Key
      >;
      this.keys.E.on("down", () => {
        this.interactPressed = true;
      });
      this.keys.ESC.on("down", () => {
        this.cancelPressed = true;
      });
      for (const key of [this.cursors.up, this.keys.W]) {
        key.on("down", () => {
          if (this.ticketOffice) this.ticketDirection = -1;
        });
      }
      for (const key of [this.cursors.down, this.keys.S]) {
        key.on("down", () => {
          if (this.ticketOffice) this.ticketDirection = 1;
        });
      }
    }

    this.publish();
  }

  update(time: number) {
    if (!this.player || !this.keys || !this.cursors) {
      return;
    }

    const minute = this.session.clock.preciseMinutes;
    for (const { train, route, stopX, entryX, exitX } of this.platformTrains) {
      const approach = trainApproachProgress(route, minute);
      const departure = trainDepartureProgress(route, minute);
      train.setVisible(approach !== null || departure !== null);
      if (approach !== null) {
        train.x = Phaser.Math.Linear(entryX, stopX, Phaser.Math.Easing.Quadratic.Out(approach));
      } else if (departure !== null) {
        train.x = Phaser.Math.Linear(stopX, exitX, Phaser.Math.Easing.Quadratic.In(departure));
      }
    }
    this.updateEnemies();
    if (this.altarGlow && !this.session.hasClue("ritual-sealed")) {
      this.altarGlow.setAlpha(0.75 + Math.sin(time / 270) * 0.25);
    }

    if (this.session.trip) {
      if (this.session.depart()) this.scene.start("JourneyScene");
      return;
    }

    const pressedInteract = this.interactPressed;
    const pressedCancel = this.cancelPressed;
    this.interactPressed = false;
    this.cancelPressed = false;
    if (this.ticketOffice) {
      this.updateTicketOffice(this.ticketOffice, pressedInteract, pressedCancel);
      return;
    }
    if (this.infoOffice) {
      if (pressedCancel && this.infoOffice === "map") {
        this.infoOffice = "menu";
      } else if (pressedCancel) {
        this.infoOffice = null;
        this.infoDoorLocked = this.cursors.up.isDown || this.keys.W.isDown;
        this.facing = "down";
        if (this.infoBuilding) {
          this.player.body?.reset(this.infoBuilding.x, this.infoBuilding.y + this.infoBuilding.height / 2 + 14);
        }
      } else if (pressedInteract && this.infoOffice === "menu") {
        this.infoOffice = "map";
      } else {
        return;
      }
      this.publish();
      return;
    }
    if (this.dialogue !== null) {
      if (this.dialogue.kind === "follow-up" && pressedCancel) {
        this.dialogue = null;
        this.publish();
      } else if (pressedInteract) {
        const answer = this.dialogue.kind === "follow-up" && this.session.askFollowUp(this.dialogue.id)
          ? followUps[this.dialogue.id].answer
          : null;
        this.dialogue = answer ? { kind: "text", text: answer } : null;
        if (answer) this.message = answer;
        this.publish();
      }
      return;
    }

    let x = 0;
    let y = 0;
    const movingNorth = this.cursors.up.isDown || this.keys.W.isDown;
    if (!movingNorth) {
      this.ticketDoorLocked = false;
      this.infoDoorLocked = false;
    }

    if (this.cursors.left.isDown || this.keys.A.isDown) x--;
    if (this.cursors.right.isDown || this.keys.D.isDown) x++;
    if (movingNorth) y--;
    if (this.cursors.down.isDown || this.keys.S.isDown) y++;

    if (y !== 0) this.facing = y < 0 ? "up" : "down";
    else if (x !== 0) this.facing = x < 0 ? "left" : "right";

    const body = this.player.body;
    const info = this.infoBuilding;
    if (info && y < 0 && !this.infoDoorLocked && body &&
        Math.abs(body.center.x - info.x) <= DOOR_WIDTH / 2 &&
        Math.abs(body.top - (info.y + info.height / 2)) <= 1) {
      this.player.setVelocity(0, 0);
      this.infoOffice = "menu";
      this.publish();
      return;
    }
    const office = this.ticketBuilding;
    if (office && y < 0 && !this.ticketDoorLocked && body &&
        Math.abs(body.center.x - office.x) <= DOOR_WIDTH / 2 &&
        Math.abs(body.top - (office.y + office.height / 2)) <= 1) {
      this.player.setVelocity(0, 0);
      this.ticketOffice = {
        selectedIndex: 0,
        receipt: "",
        destinations: routesFrom(this.town.id).map((route) => ({
          id: route.id,
          destination: route.destination,
        })),
      };
      this.publish();
      return;
    }

    const direction = new Phaser.Math.Vector2(x, y)
      .normalize()
      .scale(PLAYER_SPEED);

    this.player.setVelocity(direction.x, direction.y);

    if (pressedInteract && this.player.body) {
      this.interact(findFacingTarget(this.player.body.center, this.facing, this.interactables));
    }
  }

  private drawTown() {
    const g = this.add.graphics();
    const { width, height } = this.town;

    g.fillStyle(this.colors.grass);
    g.fillRect(0, 0, width, height);
    g.fillStyle(this.colors.grassDark).fillRect(0, 0, width, 25);
    for (let x = 8; x < width; x += 28) {
      const top = 4 + (x * 7 % 9);
      g.fillStyle(this.colors.outline).fillRect(x, top, 13, 24 - top);
      g.fillStyle(this.colors.roofDark).fillRect(x + 2, top + 3, 9, 21 - top);
    }

    const { horizontal, vertical } = this.town.roads;
    g.fillStyle(this.colors.path);
    g.fillRect(0, horizontal.y, width, horizontal.height);
    g.fillRect(vertical.x, 0, vertical.width, height);
    for (const platform of this.town.platforms) {
      g.fillRect(platform.x - 10, platform.y, 20, horizontal.y - platform.y);
    }

    g.fillStyle(this.colors.pathDetail);
    g.fillRect(0, horizontal.y, width, 2);
    g.fillRect(0, horizontal.y + horizontal.height - 2, width, 2);
    g.fillRect(vertical.x, 0, 2, height);
    g.fillRect(vertical.x + vertical.width - 2, 0, 2, height);
    for (let y = horizontal.y + 6; y < horizontal.y + horizontal.height - 3; y += 7) {
      for (let x = y % 5; x < width - 3; x += 11) g.fillRect(x, y, 4, 1);
    }

    if (this.town.river) {
      g.fillStyle(this.colors.river);
      g.fillRect(0, this.town.river.y, width, this.town.river.height);
      g.fillStyle(this.colors.riverDark);
      g.fillRect(0, this.town.river.y, width, 2);
      g.fillStyle(0x658585);
      for (let x = 5; x < width - 14; x += 28) {
        g.fillRect(x, this.town.river.y + 4 + (x % Math.max(1, this.town.river.height - 7)), 11, 1);
      }
    }

    g.fillStyle(this.colors.grassDark);
    for (let y = 20; y < height; y += 32) {
      for (let x = 20; x < width; x += 48) {
        const onRoad =
          (y > horizontal.y - 5 && y < horizontal.y + horizontal.height + 5) ||
          (x > vertical.x - 5 && x < vertical.x + vertical.width + 5);
        const onRiver = this.town.river && y >= this.town.river.y;
        if (onRoad || onRiver) continue;

        g.fillRect(x, y, 3, 1);
        g.fillRect(x + 5, y + 3, 2, 1);
      }
    }

    g.setDepth(-10);
  }

  private ensurePlayerTexture() {
    if (this.textures.exists("greyhaven-player")) return;

    const g = this.add.graphics();

    g.fillStyle(this.colors.outline);
    g.fillRect(4, 1, 8, 4);

    g.fillStyle(this.colors.roofDark);
    g.fillRect(5, 2, 6, 3);

    g.fillStyle(this.colors.skin);
    g.fillRect(5, 5, 6, 4);

    g.fillStyle(this.colors.wood);
    g.fillRect(4, 9, 8, 4);

    g.fillStyle(this.colors.skin);
    g.fillRect(3, 9, 1, 4);
    g.fillRect(12, 9, 1, 4);

    g.fillStyle(this.colors.outline);
    g.fillRect(5, 13, 2, 3);
    g.fillRect(9, 13, 2, 3);

    g.generateTexture("greyhaven-player", 16, 16);
    g.destroy();
  }

  private addBuilding(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
  ) {
    this.add.rectangle(x + 2, y + 3, w, h, this.colors.outline).setDepth(1);

    this.add.rectangle(x, y, w, h, this.colors.wall).setDepth(2);

    this.add.rectangle(x, y - h / 2 + 10, w, 20, this.colors.roof).setDepth(3);

    this.add.rectangle(x, y - h / 2 + 1, w, 3, this.colors.roofDark).setDepth(4);
    const details = this.add.graphics().setDepth(4);
    details.fillStyle(this.colors.roofDark, 0.54);
    for (let row = 5; row < 18; row += 5) {
      details.fillRect(x - w / 2 + 2, y - h / 2 + row, w - 4, 1);
      for (let col = row % 3 + 6; col < w - 3; col += 9) {
        details.fillRect(x - w / 2 + col, y - h / 2 + row + 1, 1, 3);
      }
    }
    for (const dx of [-w / 2 + 8, w / 2 - 8]) {
      details.fillStyle(this.colors.outline).fillRect(x + dx - 4, y + h / 2 - 14, 8, 9);
      details.fillStyle(0xd8bb7e).fillRect(x + dx - 3, y + h / 2 - 13, 6, 6);
      details.fillStyle(this.colors.outline).fillRect(x + dx, y + h / 2 - 13, 1, 6);
    }
    this.add.rectangle(x, y + h / 2 + 2, 16, 3, this.colors.pathDetail).setDepth(1);

    this.add.rectangle(x, y + h / 2 - 8, DOOR_WIDTH, 16, this.colors.wood).setDepth(4);

    this.add.rectangle(x, y - 4, label.length * 6 + 4, 11, this.colors.wood).setDepth(5);
    drawPixelLabel(this.add.graphics().setDepth(6), label, x, y - 4, this.colors.paper);

    this.addObstacle(x, y, w, h);
  }

  private addTree(x: number, y: number) {
    this.add.rectangle(x, y + 8, 5, 12, this.colors.wood).setDepth(2);

    this.add
      .rectangle(x - 10, y - 10, 20, 20, this.colors.outline)
      .setOrigin(0, 0)
      .setDepth(3);

    this.add
      .rectangle(x - 8, y - 8, 16, 16, this.colors.grassDark)
      .setOrigin(0, 0)
      .setDepth(4);

    this.addObstacle(x, y + 6, 12, 10);
  }

  private addObstacle(x: number, y: number, width: number, height: number) {
    this.obstacles.add(this.add.zone(x, y, width, height));
  }

  private addRailway() {
    const platforms = [...this.town.platforms].sort((left, right) => left.x - right.x);
    const railY = platforms[0].y - 18;
    const { width } = this.town;
    const rails = this.add.graphics().setDepth(1);
    rails.fillStyle(0x464447).fillRect(0, railY - 9, width, 18);
    rails.fillStyle(this.colors.wood);
    for (let x = 2; x < width; x += 9) rails.fillRect(x, railY - 7, 4, 14);
    rails.fillStyle(0x9c9fa1).fillRect(0, railY - 4, width, 2);
    rails.fillRect(0, railY + 4, width, 2);

    // Stations provide the colliders for the occupied stretches of track.
    let edge = 0;
    for (const platform of platforms) {
      const gap = platform.x - 35 - edge;
      if (gap > 0) this.addObstacle(edge + gap / 2, railY, gap, 14);
      edge = platform.x + 35;
    }
    if (edge < width) this.addObstacle((edge + width) / 2, railY, width - edge, 14);
  }

  private addEnemy({ id, x, y, kind }: NonNullable<TownLayout["enemies"]>[number]) {
    if (!this.textures.exists(kind)) {
      const art = this.add.graphics();
      art.fillStyle(0x242131).fillRect(3, 4, 10, 10);
      art.fillStyle(kind === "cultist" ? 0x813e52 : 0x5c8c85);
      art.fillRect(5, 1, 6, 3).fillRect(4, 4, 8, 6).fillRect(2, 10, 12, 4);
      art.fillStyle(0xe4ba85).fillRect(5, 6, 2, 1).fillRect(9, 6, 2, 1);
      art.generateTexture(kind, 16, 16);
      art.destroy();
    }
    const sprite = this.physics.add.sprite(x, y, kind).setDepth(8).setCollideWorldBounds(true);
    sprite.body?.setSize(12, 12);
    this.physics.add.collider(sprite, this.obstacles);
    this.physics.add.overlap(this.player, sprite, () => {
      if (!this.dialogue && !this.ticketOffice && !this.infoOffice && !this.session.trip) {
        this.player.body?.reset(this.town.arrivalSpawn.x, this.town.arrivalSpawn.y);
        this.message = "Driven back to the station. Face an enemy and press E to use a ward stone.";
        this.publish();
      }
    });
    const target: Interactable = { x, y, id, radius: 29, kind: "enemy", label: kind, gameObject: sprite };
    this.interactables.push(target);
    this.enemies.push({ sprite, target, homeX: x, homeY: y });
  }

  private updateEnemies() {
    const paused = this.dialogue || this.ticketOffice || this.infoOffice || this.session.trip;
    for (const { sprite, target, homeX, homeY } of this.enemies) {
      if (!sprite.active) continue;
      target.x = sprite.x;
      target.y = sprite.y;
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, sprite.x, sprite.y);
      if (paused) sprite.setVelocity(0, 0);
      else if (distance < 74) this.physics.moveTo(sprite, this.player.x, this.player.y, target.label === "shade" ? 41 : 32);
      else if (Phaser.Math.Distance.Between(sprite.x, sprite.y, homeX, homeY) > 2) {
        this.physics.moveTo(sprite, homeX, homeY, 24);
      } else sprite.setVelocity(0, 0);
    }
  }

  private addAltar(x: number, y: number) {
    const stone = this.add.graphics().setDepth(4);
    stone.fillStyle(0x2d2939).fillRect(x - 33, y - 17, 66, 31);
    stone.lineStyle(2, 0x8a799a).strokeEllipse(x, y, 61, 27);
    stone.fillStyle(0x635974).fillRect(x - 15, y - 9, 30, 16);
    stone.fillStyle(0xc2a6bc).fillRect(x - 15, y - 9, 30, 3);
    this.altarGlow = this.add.graphics().setDepth(5).setVisible(!this.session.hasClue("ritual-sealed"));
    this.altarGlow.fillStyle(0x68bea8, 0.65).fillEllipse(x, y - 10, 32, 24);
    this.altarGlow.fillStyle(0x283746).fillRect(x - 9, y - 23, 18, 16);
    for (let dx = -9; dx <= 9; dx += 6) this.altarGlow.fillRect(x + dx, y - 12, 3, 12);
    this.altarGlow.fillStyle(0xd3eaa6).fillRect(x - 6, y - 16, 4, 2).fillRect(x + 2, y - 16, 4, 2);
    this.addObstacle(x, y, 30, 16);
    this.interactables.push({ x, y, radius: 28, kind: "altar", label: "altar" });
  }

  private addPerson({ x, y, name, text, followUpId }: TownLayout["people"][number]) {
    this.add.rectangle(x, y - 5, 8, 7, this.colors.skin).setDepth(6);

    this.add.rectangle(x, y + 3, 10, 9, this.colors.roofDark).setDepth(6);

    this.add.rectangle(x - 2, y + 10, 3, 4, this.colors.outline).setDepth(6);

    this.add.rectangle(x + 2, y + 10, 3, 4, this.colors.outline).setDepth(6);
    this.addObstacle(x, y + 2, 10, 21);

    this.interactables.push({
      x,
      y,
      radius: 25,
      kind: "npc",
      label: name,
      text,
      followUpId,
    });
  }

  private addBoard({ x, y, text, clueId, marker, lockedText }: TownLayout["boards"][number]) {
    const width = marker ? Math.max(30, marker.length * 6 + 6) : 18;
    this.add.rectangle(x, y, width, 16, this.colors.wood).setDepth(5);

    this.add.rectangle(x, y - 2, width - 4, 10, this.colors.paper).setDepth(6);
    if (marker) {
      drawPixelLabel(this.add.graphics().setDepth(7), marker, x, y - 2, this.colors.outline);
    }
    this.addObstacle(x, y, width, 16);

    this.interactables.push({
      x,
      y,
      radius: 24,
      kind: "board",
      label: "noticeboard",
      text,
      clueId,
      lockedText,
    });
  }

  private addTimeTable(x: number, y: number, routeId: string) {
    this.add.rectangle(x, y, 18, 16, this.colors.wood).setDepth(5);

    this.add.rectangle(x, y - 2, 14, 10, this.colors.paper).setDepth(6);
    this.addObstacle(x, y, 18, 16);

    drawPixelLabel(this.add.graphics().setDepth(7), "T", x, y - 2, this.colors.outline);

    this.interactables.push({
      x,
      y,
      radius: 24,
      kind: "timetable",
      label: "timetable",
      routeId,
    });
  }

  private addItem({ x, y, label, id, pickupId }: TownLayout["items"][number]) {
    const item = this.add
      .rectangle(x, y, 7, 7, id === "ward" ? 0x8be6d1 : this.colors.gold)
      .setStrokeStyle(1, this.colors.wood)
      .setDepth(5);
    this.obstacles.add(item);

    this.interactables.push({
      x,
      y,
      radius: 20,
      kind: "item",
      id,
      pickupId,
      label,
      gameObject: item,
    });
  }

  private addPlatform(x: number, y: number, routeId: string) {
    const route = routeById(routeId);
    if (!route) return;

    const trainY = y - 18;
    this.add.rectangle(x + 16, y, 116, 34, this.colors.pathDetail).setDepth(0);

    // Keep the track clear when empty so the train cannot arrive on top of the player.
    const track = this.add.zone(x, trainY, 70, 14);
    this.physics.add.existing(track, true);
    this.physics.add.collider(this.player, track, () => {
      if (trainApproachProgress(route, this.session.clock.preciseMinutes) === 1) this.touchTrain(route);
    });

    const train = this.add.graphics();
    train.fillStyle(this.colors.outline).fillRect(-35, -7, 70, 14);
    train.fillStyle(this.colors.roofDark).fillRect(-33, -5, 42, 10);
    train.fillStyle(this.colors.wood).fillRect(12, -5, 21, 10);
    train.fillStyle(this.colors.paper);
    for (const windowX of [-29, -18, 4, 17]) {
      train.fillRect(windowX, -3, 5, 4);
    }
    train.fillStyle(this.colors.paper).fillRect(-8, -5, 8, 12);
    train.fillStyle(this.colors.outline).fillRect(-6, -3, 4, 10);
    train.fillStyle(this.colors.gold).fillRect(32, -3, 2, 5);
    const entersFromLeft = x < this.town.width / 2;
    const entryX = entersFromLeft ? -40 : this.town.width + 40;
    const exitX = route.direction === "east" ? this.town.width + 40 : -40;
    this.platformTrains.push({
      train: this.add.container(entryX, trainY, [train])
        .setScale(entersFromLeft ? 1 : -1, 1)
        .setDepth(4).setVisible(false),
      route, stopX: x, entryX, exitX,
    });
  }

  private touchTrain(route: Readonly<RailwayRoute>) {
    if (this.dialogue || this.ticketOffice || this.infoOffice) return;

    const result = this.session.board(route);
    if (result?.kind === "confirmed") {
      this.player.disableBody(true, true);
      this.message = `On board for ${route.destination}. Departure ${formatClock(result.departure)}.`;
      this.publish();
    } else if (result?.kind === "ticket-required") {
      const message = `Get a free ${route.destination} ticket at the TICKETS building to board.`;
      if (this.message !== message) {
        this.message = message;
        this.publish();
      }
    }
  }

  private interact(target?: Interactable) {
    if (!target) {
      this.message = "Nothing in reach ahead.";
      this.publish();
      return;
    }

    switch (target.kind) {
      case "npc": {
        const { followUpId } = target;
        if (followUpId && this.session.canAsk(followUpId)) {
          this.dialogue = { kind: "follow-up", id: followUpId };
        } else {
          const followUp = followUpId && followUps[followUpId];
          const text = followUp && this.session.hasClue(followUp.testimony) ? followUp.answer : target.text;
          this.dialogue = { kind: "text", text: text ?? "" };
        }
        break;
      }

      case "board": {
        const canRead = !target.clueId || this.session.recordClue(target.clueId);
        const text = canRead ? target.text : target.lockedText;
        this.dialogue = { kind: "text", text: text ?? "" };
        break;
      }

      case "timetable":
        this.dialogue = { kind: "timetable", routeId: target.routeId ?? "" };
        break;

      case "enemy":
        if (target.id && this.session.banishEnemy(target.id)) {
          target.gameObject?.destroy();
          this.interactables = this.interactables.filter(object => object !== target);
          this.message = "The ward stone cracks. The enemy retreats.";
        } else {
          this.message = "A ward stone is required to banish this enemy.";
        }
        break;

      case "altar": {
        const result = this.session.sealRitual();
        const response = {
          sealed: "The wards take hold. The shape beneath the altar recedes, and Cthulhu's summons falls silent.",
          "already-sealed": "The altar is sealed. The reef is quiet.",
          "need-clue": "The cult's manifest may explain how to interrupt the ritual. Search Brackwater.",
          "need-wards": "Two ward stones are needed to seal the altar.",
        };
        if (result === "sealed") {
          this.altarGlow?.setVisible(false);
          for (const { sprite } of this.enemies) if (sprite.active) sprite.destroy();
          this.interactables = this.interactables.filter(object => object.kind !== "enemy");
        }
        this.dialogue = { kind: "text", text: response[result] };
        break;
      }

      case "item":
        if (target.id && this.session.collectItem(target.id, target.pickupId)) {
          this.message = `Collected ${target.label}.`;
          target.gameObject?.destroy();

          this.interactables = this.interactables.filter(
            (object) => object !== target,
          );
        }
        break;
    }

    if (this.dialogue !== null) {
      if (this.dialogue.kind === "text") this.message = this.dialogue.text;
      if (this.dialogue.kind === "timetable") this.message = "Checked the railway timetable.";
      this.player.setVelocity(0, 0);
    }
    this.publish();
  }

  private updateTicketOffice(office: TicketOfficeView, confirm: boolean, leave: boolean) {
    const direction = this.ticketDirection;
    this.ticketDirection = 0;
    const routes = routesFrom(this.town.id);
    if (leave) {
      this.ticketOffice = null;
      this.ticketDoorLocked = this.cursors.up.isDown || this.keys.W.isDown;
      this.facing = "down";
      if (this.ticketBuilding) {
        this.player.body?.reset(this.ticketBuilding.x, this.ticketBuilding.y + this.ticketBuilding.height / 2 + 14);
      }
      this.publish();
      return;
    }

    const selectedIndex = Phaser.Math.Clamp(office.selectedIndex + direction, 0, Math.max(routes.length - 1, 0));
    const route = routes[selectedIndex];
    if (confirm && route) {
      const updatedInventory = issueTicket(this.session.inventory, route);
      this.message = updatedInventory === this.session.inventory
        ? `You already have a ticket to ${route.destination}.`
        : `Collected a free ticket to ${route.destination}.`;
      this.session.inventory = updatedInventory;
      this.ticketOffice = { ...office, selectedIndex, receipt: this.message };
      this.publish();
    } else if (selectedIndex !== office.selectedIndex) {
      this.ticketOffice = { ...office, selectedIndex, receipt: "" };
      this.publish();
    }
  }

  private publish() {
    this.reporter({
      message: this.message,
      dialogue: this.dialogue,
      ticketOffice: this.ticketOffice,
      infoOffice: this.infoOffice,
      townId: this.town.id,
      notebook: this.session.notebook,
      inventory: inventoryToList(this.session.inventory, ITEM_LABELS),
      placeName: this.town.name,
      placeEyebrow: this.town.eyebrow,
      leadTitle: this.town.leadTitle,
    });
  }
}
