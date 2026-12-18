const MINUTES_PER_DAY = 24 * 60;
const GAME_MS_PER_MINUTE = 60_000;
const REAL_MS_PER_DAY = 30 * 60_000;
const CLOCK_RATE = MINUTES_PER_DAY * GAME_MS_PER_MINUTE / REAL_MS_PER_DAY;

export type WorldTime = { day: number; hour: number; minute: number };

export function worldTimeAt(totalMinutes: number): WorldTime {
  const minuteOfDay = totalMinutes % MINUTES_PER_DAY;
  return {
    day: Math.floor(totalMinutes / MINUTES_PER_DAY) + 1,
    hour: Math.floor(minuteOfDay / 60),
    minute: minuteOfDay % 60,
  };
}

export class WorldClock {
  private elapsedGameMs: number;

  constructor(startMinute = 0) {
    this.elapsedGameMs = startMinute * GAME_MS_PER_MINUTE;
  }

  get totalMinutes(): number {
    return Math.floor(this.preciseMinutes);
  }

  get preciseMinutes(): number {
    return this.elapsedGameMs / GAME_MS_PER_MINUTE;
  }

  advanceRealTime(elapsedMs: number): void {
    this.elapsedGameMs += elapsedMs * CLOCK_RATE;
  }

  advanceGameMinutes(minutes: number): void {
    this.elapsedGameMs += minutes * GAME_MS_PER_MINUTE;
  }

  setTotalMinutes(minutes: number): void {
    this.elapsedGameMs = minutes * GAME_MS_PER_MINUTE;
  }
}

export function formatClock(totalMinutes: number): string {
  const { day, hour, minute } = worldTimeAt(totalMinutes);
  return `Day ${day} · ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}
