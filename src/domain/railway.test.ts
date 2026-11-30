import { greyhavenToNorthbridge, nextDepartureMinute } from './railway';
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
