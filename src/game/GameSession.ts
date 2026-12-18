import { addItem, removeItem, type Inventory } from "../domain/inventory";
import {
  boardCluePrerequisites,
  canAskFollowUp,
  followUps,
  type BoardClueId,
  type ClueId,
  type FollowUpId,
} from "../domain/mystery";
import {
  arrivalMinute,
  checkBoarding,
  useTicket,
  type BoardingResult,
  type RailwayRoute,
} from "../domain/railway";
import { WorldClock } from "../domain/worldClock";

type Trip = {
  phase: "waiting" | "traveling";
  route: Readonly<RailwayRoute>;
  departureMinute: number;
};

export class GameSession {
  readonly clock = new WorldClock(8 * 60);
  inventory: Inventory = {};
  townId = "greyhaven";
  private currentTrip: Trip | null = null;
  private collectedItems = new Map<string, Set<string>>();
  private discoveredClues = new Set<ClueId>();
  private banishedEnemies = new Set<string>();

  get notebook(): readonly ClueId[] {
    return [...this.discoveredClues];
  }

  canAsk(id: FollowUpId): boolean {
    return canAskFollowUp(followUps[id], this.discoveredClues);
  }

  hasClue(id: ClueId): boolean {
    return this.discoveredClues.has(id);
  }

  hasBanishedEnemy(id: string): boolean {
    return this.banishedEnemies.has(id);
  }

  banishEnemy(id: string): boolean {
    if (this.hasBanishedEnemy(id) || !this.inventory.ward) return false;
    this.inventory = removeItem(this.inventory, "ward");
    this.banishedEnemies.add(id);
    return true;
  }

  sealRitual(): "sealed" | "already-sealed" | "need-clue" | "need-wards" {
    if (this.hasClue("ritual-sealed")) return "already-sealed";
    if (!this.hasClue("tide-manifest")) return "need-clue";
    if ((this.inventory.ward ?? 0) < 2) return "need-wards";

    this.inventory = removeItem(removeItem(this.inventory, "ward"), "ward");
    this.discoveredClues.add("ritual-sealed");
    return "sealed";
  }

  recordClue(id: BoardClueId): boolean {
    const prerequisite = boardCluePrerequisites[id];
    if (prerequisite && !this.hasClue(prerequisite)) return false;
    this.discoveredClues.add(id);
    return true;
  }

  askFollowUp(id: FollowUpId): boolean {
    if (!this.canAsk(id)) return false;
    this.discoveredClues.add(followUps[id].testimony);
    return true;
  }

  get trip(): Readonly<Trip> | null {
    return this.currentTrip;
  }

  hasCollectedItem(itemId: string): boolean {
    return this.collectedItems.get(this.townId)?.has(itemId) ?? false;
  }

  collectItem(itemId: string, pickupId = itemId): boolean {
    if (this.hasCollectedItem(pickupId)) return false;

    const collectedHere = this.collectedItems.get(this.townId) ?? new Set<string>();
    collectedHere.add(pickupId);
    this.collectedItems.set(this.townId, collectedHere);
    this.inventory = addItem(this.inventory, itemId);
    return true;
  }

  board(route: Readonly<RailwayRoute>): BoardingResult | undefined {
    if (this.trip || route.originTownId !== this.townId) return;

    const result = checkBoarding(route, this.clock.totalMinutes, this.inventory);
    if (result.kind === "confirmed") {
      this.currentTrip = { phase: "waiting", route, departureMinute: result.departure };
    }
    return result;
  }

  advanceRealTime(elapsedMs: number) {
    const trip = this.trip;
    if (trip?.phase === "traveling") return;

    this.clock.advanceRealTime(elapsedMs);
    // A delayed frame cannot carry a boarded player past the scheduled departure.
    if (trip && this.clock.totalMinutes >= trip.departureMinute) {
      this.clock.setTotalMinutes(trip.departureMinute);
    }
  }

  depart(): boolean {
    const trip = this.trip;
    if (trip?.phase !== "waiting" || this.clock.totalMinutes < trip.departureMinute) {
      return false;
    }

    this.inventory = useTicket(this.inventory, trip.route);
    this.currentTrip = { ...trip, phase: "traveling" };
    return true;
  }

  arrive(): boolean {
    const trip = this.trip;
    if (trip?.phase !== "traveling") return false;

    this.clock.setTotalMinutes(arrivalMinute(trip.route, trip.departureMinute));
    this.townId = trip.route.destinationTownId;
    this.currentTrip = null;
    return true;
  }
}
