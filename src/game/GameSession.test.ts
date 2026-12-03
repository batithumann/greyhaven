import {
  eastwickToNorthbridge,
  greyhavenToNorthbridge,
  issueTicket,
  northbridgeToEastwick,
  northbridgeToGreyhaven,
  routesFrom,
  ticketItemId,
} from "../domain/railway";
import { GameSession } from "./GameSession";

const route = greyhavenToNorthbridge;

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
    expect(session.hasCollectedItem("notes")).toBe(false);
    session.clock.setTotalMinutes(10 * 60 + 59);
    expect(session.board(northbridgeToGreyhaven)).toEqual({ kind: "ticket-required" });
    session.inventory = issueTicket(session.inventory, northbridgeToGreyhaven);
    expect(session.board(northbridgeToGreyhaven)).toEqual({ kind: "confirmed", departure: 11 * 60 });
    session.advanceRealTime(1_250);
    expect(session.depart()).toBe(true);
    expect(session.arrive()).toBe(true);

    expect(session.townId).toBe("greyhaven");
    expect(session.clock.totalMinutes).toBe(12 * 60);
    expect(session.hasCollectedItem("notes")).toBe(true);
    expect(session.collectItem("notes")).toBe(false);
    expect(session.hasCollectedItem("token")).toBe(false);
    expect(session.inventory).toEqual({ notes: 1 });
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
    expect(routesFrom(session.townId)).toEqual([eastwickToNorthbridge]);
    expect(session.inventory).toEqual({ [ticketItemId(northbridgeToGreyhaven)]: 1 });

    session.clock.setTotalMinutes(12 * 60 + 59);
    expect(session.board(eastwickToNorthbridge)).toEqual({ kind: "ticket-required" });
    session.inventory = issueTicket(session.inventory, eastwickToNorthbridge);
    expect(session.board(eastwickToNorthbridge)).toEqual({ kind: "confirmed", departure: 13 * 60 });
    session.advanceRealTime(1_250);
    expect(session.depart()).toBe(true);
    expect(session.arrive()).toBe(true);
    expect(session.townId).toBe("northbridge");
    expect(session.clock.totalMinutes).toBe(14 * 60);
    expect(session.inventory).toEqual({ [ticketItemId(northbridgeToGreyhaven)]: 1 });
  });
});
