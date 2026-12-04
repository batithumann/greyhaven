import Phaser from "phaser";
import type { Dialogue, TicketOfficeView, TownSnapshot } from "../../app/App";
import { findFacingTarget, type Facing } from "../../domain/interaction";
import { inventoryToList } from "../../domain/inventory";
import { followUps, type FollowUpId } from "../../domain/mystery";
import {
  boardingWindow,
  issueTicket,
  routeById,
  routesFrom,
  type RailwayRoute,
} from "../../domain/railway";
import { formatClock } from "../../domain/worldClock";
import type { GameSession } from "../GameSession";
import { ITEM_LABELS } from "../itemLabels";
import { getTown, type TownBuilding, type TownLayout } from "../towns";

type Reporter = (snapshot: TownSnapshot) => void;

type Interactable = {
  x: number;
  y: number;
  radius: number;
  kind: "npc" | "board" | "item" | "timetable";
  id?: string;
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
  private platformTrains: { train: Phaser.GameObjects.Container; route: Readonly<RailwayRoute> }[] = [];
  private interactables: Interactable[] = [];
  private town!: TownLayout;
  private ticketBuilding?: TownBuilding;
  private facing: Facing = "down";
  private dialogue: Dialogue | null = null;
  private ticketOffice: TicketOfficeView | null = null;
  private ticketDirection = 0;
  private ticketDoorLocked = false;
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
    this.ticketBuilding = this.town.buildings.find((building) => building.ticketOffice);
    this.interactables = [];
    this.platformTrains = [];
    this.dialogue = null;
    this.ticketOffice = null;
    this.ticketDirection = 0;
    this.ticketDoorLocked = false;
    this.interactPressed = false;
    this.cancelPressed = false;
    this.facing = "down";
    this.message = this.town.welcome;

    this.drawTown();
    this.ensurePlayerTexture();

    this.physics.world.setBounds(0, 0, this.town.width, this.town.height);

    this.obstacles = this.physics.add.staticGroup();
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
      if (!this.session.hasCollectedItem(item.id)) this.addItem(item.x, item.y, item.label, item.id);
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

  update() {
    if (!this.player || !this.keys || !this.cursors) {
      return;
    }

    const minute = this.session.clock.totalMinutes;
    for (const { train, route } of this.platformTrains) {
      const visible = boardingWindow(route, minute).isOpen;
      if (train.visible !== visible) train.setVisible(visible);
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
    if (!movingNorth) this.ticketDoorLocked = false;

    if (this.cursors.left.isDown || this.keys.A.isDown) x--;
    if (this.cursors.right.isDown || this.keys.D.isDown) x++;
    if (movingNorth) y--;
    if (this.cursors.down.isDown || this.keys.S.isDown) y++;

    if (y !== 0) this.facing = y < 0 ? "up" : "down";
    else if (x !== 0) this.facing = x < 0 ? "left" : "right";

    const body = this.player.body;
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

    g.fillStyle(COLORS.grass);
    g.fillRect(0, 0, width, height);

    const { horizontal, vertical } = this.town.roads;
    g.fillStyle(COLORS.path);
    g.fillRect(0, horizontal.y, width, horizontal.height);
    g.fillRect(vertical.x, 0, vertical.width, height);

    g.fillStyle(COLORS.pathDetail);
    g.fillRect(0, horizontal.y, width, 2);
    g.fillRect(0, horizontal.y + horizontal.height - 2, width, 2);
    g.fillRect(vertical.x, 0, 2, height);
    g.fillRect(vertical.x + vertical.width - 2, 0, 2, height);

    if (this.town.river) {
      g.fillStyle(COLORS.river);
      g.fillRect(0, this.town.river.y, width, this.town.river.height);
      g.fillStyle(COLORS.riverDark);
      g.fillRect(0, this.town.river.y, width, 2);
    }

    g.fillStyle(COLORS.grassDark);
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

    g.fillStyle(COLORS.outline);
    g.fillRect(4, 1, 8, 4);

    g.fillStyle(COLORS.roofDark);
    g.fillRect(5, 2, 6, 3);

    g.fillStyle(COLORS.skin);
    g.fillRect(5, 5, 6, 4);

    g.fillStyle(COLORS.wood);
    g.fillRect(4, 9, 8, 4);

    g.fillStyle(COLORS.skin);
    g.fillRect(3, 9, 1, 4);
    g.fillRect(12, 9, 1, 4);

    g.fillStyle(COLORS.outline);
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
    this.add.rectangle(x + 2, y + 3, w, h, COLORS.outline).setDepth(1);

    this.add.rectangle(x, y, w, h, COLORS.wall).setDepth(2);

    this.add.rectangle(x, y - h / 2 + 10, w, 20, COLORS.roof).setDepth(3);

    this.add.rectangle(x, y - h / 2 + 1, w, 3, COLORS.roofDark).setDepth(4);

    this.add.rectangle(x, y + h / 2 - 8, DOOR_WIDTH, 16, COLORS.wood).setDepth(4);

    this.add
      .text(x, y - 2, label, {
        fontFamily: "monospace",
        fontSize: "8px",
        color: "#344b42",
      })
      .setOrigin(0.5)
      .setDepth(5);

    this.addObstacle(x, y, w, h);
  }

  private addTree(x: number, y: number) {
    this.add.rectangle(x, y + 8, 5, 12, COLORS.wood).setDepth(2);

    this.add
      .rectangle(x - 10, y - 10, 20, 20, COLORS.outline)
      .setOrigin(0, 0)
      .setDepth(3);

    this.add
      .rectangle(x - 8, y - 8, 16, 16, COLORS.grassDark)
      .setOrigin(0, 0)
      .setDepth(4);

    this.addObstacle(x, y + 6, 12, 10);
  }

  private addObstacle(x: number, y: number, width: number, height: number) {
    this.obstacles.add(this.add.zone(x, y, width, height));
  }

  private addPerson({ x, y, name, text, followUpId }: TownLayout["people"][number]) {
    this.add.rectangle(x, y - 5, 8, 7, COLORS.skin).setDepth(6);

    this.add.rectangle(x, y + 3, 10, 9, COLORS.roofDark).setDepth(6);

    this.add.rectangle(x - 2, y + 10, 3, 4, COLORS.outline).setDepth(6);

    this.add.rectangle(x + 2, y + 10, 3, 4, COLORS.outline).setDepth(6);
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
    const width = marker ? Math.max(30, marker.length * 5 + 6) : 18;
    this.add.rectangle(x, y, width, 16, COLORS.wood).setDepth(5);

    this.add.rectangle(x, y - 2, width - 4, 10, COLORS.paper).setDepth(6);
    if (marker) {
      this.add.text(x, y - 2, marker, {
        fontFamily: "monospace",
        fontSize: "7px",
        color: "#344b42",
      }).setOrigin(0.5).setDepth(7);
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
    this.add.rectangle(x, y, 18, 16, COLORS.wood).setDepth(5);

    this.add.rectangle(x, y - 2, 14, 10, COLORS.paper).setDepth(6);
    this.addObstacle(x, y, 18, 16);

    this.add
      .text(x, y - 2, "T", {
        fontFamily: "monospace",
        fontSize: "8px",
        color: "#344b42",
      })
      .setOrigin(0.5)
      .setDepth(7);

    this.interactables.push({
      x,
      y,
      radius: 24,
      kind: "timetable",
      label: "timetable",
      routeId,
    });
  }

  private addItem(x: number, y: number, label: string, id: string) {
    const item = this.add
      .rectangle(x, y, 7, 7, COLORS.gold)
      .setStrokeStyle(1, COLORS.wood)
      .setDepth(5);
    this.obstacles.add(item);

    this.interactables.push({
      x,
      y,
      radius: 20,
      kind: "item",
      id,
      label,
      gameObject: item,
    });
  }

  private addPlatform(x: number, y: number, routeId: string) {
    const route = routeById(routeId);
    if (!route) return;

    const signX = x + 57;
    const trainY = y - 18;
    this.add.rectangle(x + 16, y, 116, 34, COLORS.pathDetail).setDepth(0);
    this.add.rectangle(x, y - 14, 96, 2, COLORS.wood).setDepth(1);
    this.add.rectangle(x, y - 21, 96, 2, COLORS.wood).setDepth(1);
    const signWidth = Math.max(42, route.destination.length * 5 + 4);
    this.add.rectangle(signX, y, signWidth, 12, COLORS.wood).setDepth(5);
    this.add.text(signX, y, route.destination.toUpperCase(), {
      fontFamily: "monospace",
      fontSize: "7px",
      color: "#e1d5ab",
    }).setOrigin(0.5).setDepth(6);
    this.addObstacle(signX, y, signWidth, 12);

    // Keep the track clear when empty so the train cannot arrive on top of the player.
    const track = this.add.zone(x, trainY, 70, 14);
    this.physics.add.existing(track, true);
    this.physics.add.collider(this.player, track, () => this.touchTrain(route));

    const train = this.add.graphics();
    train.fillStyle(COLORS.outline).fillRect(-35, -7, 70, 14);
    train.fillStyle(COLORS.roofDark).fillRect(-33, -5, 42, 10);
    train.fillStyle(COLORS.wood).fillRect(12, -5, 21, 10);
    train.fillStyle(COLORS.paper);
    for (const windowX of [-29, -18, 4, 17]) {
      train.fillRect(windowX, -3, 5, 4);
    }
    train.fillStyle(COLORS.paper).fillRect(-8, -5, 8, 12);
    train.fillStyle(COLORS.outline).fillRect(-6, -3, 4, 10);
    train.fillStyle(COLORS.gold).fillRect(32, -3, 2, 5);
    this.platformTrains.push({
      train: this.add.container(x, trainY, [train]).setDepth(4).setVisible(false),
      route,
    });
  }

  private touchTrain(route: Readonly<RailwayRoute>) {
    if (this.dialogue || this.ticketOffice) return;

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

      case "item":
        if (target.id && this.session.collectItem(target.id)) {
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
      notebook: this.session.notebook,
      inventory: inventoryToList(this.session.inventory, ITEM_LABELS),
      placeName: this.town.name,
      placeEyebrow: this.town.eyebrow,
      leadTitle: this.town.leadTitle,
    });
  }
}
