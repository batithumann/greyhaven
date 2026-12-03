import { greyhavenToNorthbridge, issueTicket, ticketItemId } from "../domain/railway";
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
});
