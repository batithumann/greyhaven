import { arrivalMinute, boardingWindow, checkBoarding, greyhavenToNorthbridge, issueTicket, nextDepartureMinute, ticketItemId, useTicket } from './railway';
import { worldTimeAt } from './worldClock';

describe('the Greyhaven–Northbridge timetable', () => {
  it('shows the next hourly departure', () => {
    expect(nextDepartureMinute(greyhavenToNorthbridge, 8 * 60 + 42)).toBe(9 * 60);
  });

  it('moves to the following service at the posted departure minute', () => {
    expect(nextDepartureMinute(greyhavenToNorthbridge, 8 * 60 + 59)).toBe(9 * 60);
    expect(nextDepartureMinute(greyhavenToNorthbridge, 9 * 60)).toBe(10 * 60);
  });

  it('shows the next day for a midnight departure', () => {
    const departure = nextDepartureMinute(greyhavenToNorthbridge, 23 * 60 + 59);
    expect(worldTimeAt(departure)).toEqual({ day: 2, hour: 0, minute: 0 });
  });
});

describe('boarding', () => {
  const route = greyhavenToNorthbridge;
  const ticket = issueTicket({}, route);

  it('opens ten minutes before departure and closes on the hour', () => {
    expect(checkBoarding(route, 8 * 60 + 49, ticket)).toEqual({ kind: 'waiting', opensAt: 8 * 60 + 50 });
    expect(checkBoarding(route, 8 * 60 + 50, ticket)).toEqual({ kind: 'confirmed', departure: 9 * 60 });
    expect(checkBoarding(route, 8 * 60 + 59, ticket)).toEqual({ kind: 'confirmed', departure: 9 * 60 });
    expect(checkBoarding(route, 9 * 60, ticket)).toEqual({ kind: 'waiting', opensAt: 9 * 60 + 50 });
  });

  it('requires a ticket for the route being boarded', () => {
    const otherTicket = issueTicket({}, { ...route, id: 'other-route' });
    expect(checkBoarding(route, 8 * 60 + 56, otherTicket)).toEqual({ kind: 'ticket-required' });
  });

  it('keeps the absolute departure minute when a train boards before midnight', () => {
    const window = boardingWindow(route, 23 * 60 + 50);
    expect(window.isOpen).toBe(true);
    expect(worldTimeAt(window.departure)).toEqual({ day: 2, hour: 0, minute: 0 });
    expect(boardingWindow(route, window.departure).isOpen).toBe(false);
  });
});

describe('ticket issuance', () => {
  it('adds a route ticket without charging or changing existing items', () => {
    const inventory = { token: 1 };
    const ticketId = ticketItemId(greyhavenToNorthbridge);

    expect(issueTicket(inventory, greyhavenToNorthbridge)).toEqual({ token: 1, [ticketId]: 1 });
    expect(inventory).toEqual({ token: 1 });
  });

  it('keeps one ticket per route when the same ticket is requested again', () => {
    const issued = issueTicket({}, greyhavenToNorthbridge);
    expect(issueTicket(issued, greyhavenToNorthbridge)).toBe(issued);
  });

  it('uses the route ticket at departure and keeps other items', () => {
    const packed = issueTicket({ notes: 1 }, greyhavenToNorthbridge);
    expect(useTicket(packed, greyhavenToNorthbridge)).toEqual({ notes: 1 });
  });
});

describe('travel', () => {
  it('arrives one game hour after the scheduled departure', () => {
    expect(arrivalMinute(greyhavenToNorthbridge, 9 * 60)).toBe(10 * 60);
  });
});
