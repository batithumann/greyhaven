type RailwayRoute = {
  origin: string;
  destination: string;
  intervalMinutes: number;
};

export const greyhavenToNorthbridge: Readonly<RailwayRoute> = {
  origin: 'Greyhaven',
  destination: 'Northbridge',
  intervalMinutes: 60,
};

export function nextDepartureMinute(route: RailwayRoute, currentMinute: number): number {
  return (Math.floor(currentMinute / route.intervalMinutes) + 1) * route.intervalMinutes;
}
