import { WorldClock, worldTimeAt } from './worldClock';

describe('WorldClock', () => {
  it('advances one game hour per 75 real seconds', () => {
    const clock = new WorldClock(8 * 60);

    clock.advanceRealTime(74_999);
    expect(worldTimeAt(clock.totalMinutes)).toEqual({ day: 1, hour: 8, minute: 59 });

    clock.advanceRealTime(1);
    expect(worldTimeAt(clock.totalMinutes)).toEqual({ day: 1, hour: 9, minute: 0 });
  });

  it('rolls over after 30 real minutes without losing the day count', () => {
    const clock = new WorldClock();

    clock.advanceRealTime(30 * 60_000);

    expect(worldTimeAt(clock.totalMinutes)).toEqual({ day: 2, hour: 0, minute: 0 });
    expect(clock.totalMinutes).toBe(24 * 60);
  });

  it('advances by game minutes across midnight and retains partial minutes', () => {
    const clock = new WorldClock(23 * 60 + 59);

    clock.advanceRealTime(750);
    clock.advanceGameMinutes(60);
    expect(worldTimeAt(clock.totalMinutes)).toEqual({ day: 2, hour: 0, minute: 59 });

    clock.advanceRealTime(500);
    expect(worldTimeAt(clock.totalMinutes)).toEqual({ day: 2, hour: 1, minute: 0 });
  });

  it('sets an exact minute and discards leftover real time', () => {
    const clock = new WorldClock(9 * 60);
    clock.advanceRealTime(1_000);
    clock.setTotalMinutes(10 * 60);
    expect(clock.totalMinutes).toBe(10 * 60);
    expect(worldTimeAt(clock.totalMinutes)).toEqual({ day: 1, hour: 10, minute: 0 });
  });
});
