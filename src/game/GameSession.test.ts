import {
  eastwickToNorthbridge,
  eastwickToBrackwater,
  greyhavenToNorthbridge,
  issueTicket,
  northbridgeToEastwick,
  northbridgeToGreyhaven,
  routesFrom,
  ticketItemId,
} from "../domain/railway";
import { GameSession } from "./GameSession";

const route = greyhavenToNorthbridge;

describe("field notebook", () => {
  it("unlocks each piece of evidence and records the final report once", () => {
    const session = new GameSession();
    expect(session.recordClue("depot-key-register")).toBe(false);
    expect(session.recordClue("inspection-report")).toBe(false);
    session.recordClue("northbridge-station-log");
    session.recordClue("eastwick-maintenance-log");
    expect(session.recordClue("depot-key-register")).toBe(false);

    expect(session.askFollowUp("signal")).toBe(true);
    expect(session.askFollowUp("night-relief")).toBe(false);
    expect(session.recordClue("depot-key-register")).toBe(true);
    expect(session.recordClue("depot-key-register")).toBe(true);
    expect(session.recordClue("inspection-report")).toBe(false);
    expect(session.notebook).toEqual([
      "northbridge-station-log",
      "eastwick-maintenance-log",
      "iona-testimony",
      "depot-key-register",
    ]);
    expect(session.canAsk("night-relief")).toBe(true);
    expect(session.askFollowUp("night-relief")).toBe(true);
    expect(session.canAsk("night-relief")).toBe(false);
    expect(session.askFollowUp("night-relief")).toBe(false);
    expect(session.notebook.filter(id => id === "mara-testimony")).toEqual(["mara-testimony"]);
    expect(session.recordClue("inspection-report")).toBe(true);
    expect(session.recordClue("inspection-report")).toBe(true);
    expect(session.notebook.filter(id => id === "inspection-report")).toEqual(["inspection-report"]);
  });

  it.each([
    ["northbridge-station-log", "eastwick-maintenance-log"],
    ["eastwick-maintenance-log", "northbridge-station-log"],
  ] as const)("unlocks Iona's follow-up after %s and %s", (first, second) => {
    const session = new GameSession();
    expect(session.askFollowUp("signal")).toBe(false);
    session.recordClue(first);
    session.recordClue(first);
    expect(session.notebook).toEqual([first]);
    expect(session.canAsk("signal")).toBe(false);
    expect(session.askFollowUp("signal")).toBe(false);

    session.recordClue(second);
    expect(session.canAsk("signal")).toBe(true);
    expect(session.askFollowUp("signal")).toBe(true);
    expect(session.askFollowUp("signal")).toBe(false);
    expect(session.notebook).toEqual([first, second, "iona-testimony"]);
  });
});

describe("stopping the summons", () => {
  it("requires the ritual location and reserves two stones for the altar", () => {
    const session = new GameSession();
    expect(session.recordClue("tide-manifest")).toBe(false);
    expect(session.banishEnemy("quay-cultist")).toBe(false);
    expect(session.collectItem("ward", "first")).toBe(true);
    expect(session.collectItem("ward", "second")).toBe(true);
    expect(session.collectItem("ward", "second")).toBe(false);
    expect(session.sealRitual()).toBe("need-clue");
    expect(session.banishEnemy("quay-cultist")).toBe(true);
    expect(session.banishEnemy("quay-cultist")).toBe(false);
    expect(session.hasBanishedEnemy("quay-cultist")).toBe(true);
    expect(session.inventory.ward).toBe(1);

    session.recordClue("northbridge-station-log");
    session.recordClue("eastwick-maintenance-log");
    session.askFollowUp("signal");
    session.recordClue("depot-key-register");
    session.askFollowUp("night-relief");
    session.recordClue("inspection-report");
    expect(session.recordClue("tide-manifest")).toBe(true);
    expect(session.sealRitual()).toBe("need-wards");
    expect(session.collectItem("ward", "third")).toBe(true);
    expect(session.sealRitual()).toBe("sealed");
    expect(session.sealRitual()).toBe("already-sealed");
    expect(session.inventory.ward).toBeUndefined();
    expect(session.notebook.at(-1)).toBe("ritual-sealed");
  });
});

describe("GameSession journey", () => {
  it("waits for the scheduled departure, consumes one ticket, and arrives across midnight", () => {
    const session = new GameSession();
    const departure = 24 * 60;
    session.clock.setTotalMinutes(departure - 1);
    session.inventory = issueTicket({ notes: 1 }, route);

    expect(session.board(route)).toEqual({ kind: "confirmed", departure });
    expect(session.board(route)).toBeUndefined();
    expect(session.depart()).toBe(false);
    expect(session.arrive()).toBe(false);
    expect(session.inventory[ticketItemId(route)]).toBe(1);

    session.advanceRealTime(3_000);
    expect(session.clock.totalMinutes).toBe(departure);
    expect(session.depart()).toBe(true);
    expect(session.depart()).toBe(false);
    expect(session.inventory).toEqual({ notes: 1 });

    session.advanceRealTime(6_500);
    expect(session.clock.totalMinutes).toBe(departure);
    expect(session.arrive()).toBe(true);
    expect(session.arrive()).toBe(false);
    expect(session.clock.totalMinutes).toBe(departure + route.travelMinutes);
    expect(session.townId).toBe(route.destinationTownId);
    expect(session.trip).toBeNull();
    expect(session.inventory).toEqual({ notes: 1 });

    session.advanceRealTime(1_250);
    expect(session.clock.totalMinutes).toBe(departure + route.travelMinutes + 1);
  });

  it("leaves the session at the station when a ticket is missing", () => {
    const session = new GameSession();
    session.clock.setTotalMinutes(8 * 60 + 55);

    expect(session.board(route)).toEqual({ kind: "ticket-required" });
    expect(session.trip).toBeNull();
    expect(session.townId).toBe(route.originTownId);
  });

  it("completes a round trip with distinct tickets and keeps pickups collected in Greyhaven", () => {
    const session = new GameSession();
    expect(session.collectItem("notes")).toBe(true);
    expect(routesFrom(session.townId)).toEqual([route]);
    session.inventory = issueTicket(session.inventory, route);
    session.clock.setTotalMinutes(8 * 60 + 59);
    expect(session.board(route)).toEqual({ kind: "confirmed", departure: 9 * 60 });
    session.advanceRealTime(1_250);
    expect(session.depart()).toBe(true);
    expect(session.arrive()).toBe(true);

    expect(routesFrom(session.townId)).toEqual([northbridgeToGreyhaven, northbridgeToEastwick]);
    session.recordClue("northbridge-station-log");
    expect(session.hasCollectedItem("notes")).toBe(false);
    expect(session.clock.totalMinutes).toBe(9 * 60 + 20);
    session.clock.setTotalMinutes(9 * 60 + 29);
    expect(session.board(northbridgeToGreyhaven)).toEqual({ kind: "ticket-required" });
    session.inventory = issueTicket(session.inventory, northbridgeToGreyhaven);
    expect(session.board(northbridgeToGreyhaven)).toEqual({ kind: "confirmed", departure: 9 * 60 + 30 });
    session.advanceRealTime(1_250);
    expect(session.depart()).toBe(true);
    expect(session.arrive()).toBe(true);

    expect(session.townId).toBe("greyhaven");
    expect(session.clock.totalMinutes).toBe(9 * 60 + 50);
    expect(session.hasCollectedItem("notes")).toBe(true);
    expect(session.collectItem("notes")).toBe(false);
    expect(session.hasCollectedItem("token")).toBe(false);
    expect(session.inventory).toEqual({ notes: 1 });
    expect(session.notebook).toEqual(["northbridge-station-log"]);
  });

  it("requires the correct ticket at the Northbridge branch and returns from Eastwick", () => {
    const session = new GameSession();
    session.townId = "northbridge";
    session.inventory = issueTicket(issueTicket({}, northbridgeToGreyhaven), northbridgeToEastwick);
    session.clock.setTotalMinutes(10 * 60 + 59);
    expect(session.board(northbridgeToEastwick)).toEqual({ kind: "confirmed", departure: 11 * 60 });

    session.advanceRealTime(1_250);
    expect(session.depart()).toBe(true);
    expect(session.arrive()).toBe(true);
    expect(session.townId).toBe("eastwick");
    expect(routesFrom(session.townId)).toEqual([eastwickToNorthbridge, eastwickToBrackwater]);
    expect(session.inventory).toEqual({ [ticketItemId(northbridgeToGreyhaven)]: 1 });

    session.clock.setTotalMinutes(11 * 60 + 29);
    expect(session.board(eastwickToNorthbridge)).toEqual({ kind: "ticket-required" });
    session.inventory = issueTicket(session.inventory, eastwickToNorthbridge);
    expect(session.board(eastwickToNorthbridge)).toEqual({ kind: "confirmed", departure: 11 * 60 + 30 });
    session.advanceRealTime(1_250);
    expect(session.depart()).toBe(true);
    expect(session.arrive()).toBe(true);
    expect(session.townId).toBe("northbridge");
    expect(session.clock.totalMinutes).toBe(11 * 60 + 50);
    expect(session.inventory).toEqual({ [ticketItemId(northbridgeToGreyhaven)]: 1 });
  });
});
