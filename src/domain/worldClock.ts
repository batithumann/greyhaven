const MINUTES_PER_DAY = 24 * 60;
const GAME_MS_PER_MINUTE = 60_000;
const REAL_MS_PER_DAY = 30 * 60_000;
const CLOCK_RATE = MINUTES_PER_DAY * GAME_MS_PER_MINUTE / REAL_MS_PER_DAY;

export type WorldTime = { day: number; hour: number; minute: number };

export class WorldClock {
  private elapsedGameMs: number;

  constructor(startMinute = 0) {
    this.elapsedGameMs = startMinute * GAME_MS_PER_MINUTE;
  }

  get totalMinutes(): number {
    return Math.floor(this.elapsedGameMs / GAME_MS_PER_MINUTE);
  }

  read(): WorldTime {
    const minutes = this.totalMinutes;
    const minuteOfDay = minutes % MINUTES_PER_DAY;
    return {
      day: Math.floor(minutes / MINUTES_PER_DAY) + 1,
      hour: Math.floor(minuteOfDay / 60),
      minute: minuteOfDay % 60,
    };
  }

  advanceRealTime(elapsedMs: number): void {
    this.elapsedGameMs += elapsedMs * CLOCK_RATE;
  }

  advanceGameMinutes(minutes: number): void {
    this.elapsedGameMs += minutes * GAME_MS_PER_MINUTE;
  }
}
