import { greyhavenToNorthbridge, issueTicket, nextDepartureMinute, ticketItemId } from './railway';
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
});
