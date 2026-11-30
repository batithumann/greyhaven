import { addItem, type Inventory } from './inventory';

type RailwayRoute = {
  id: string;
  origin: string;
  destination: string;
  intervalMinutes: number;
  boardingMinutes: number;
};

export const greyhavenToNorthbridge: Readonly<RailwayRoute> = {
  id: 'greyhaven-northbridge',
  origin: 'Greyhaven',
  destination: 'Northbridge',
  intervalMinutes: 60,
  boardingMinutes: 5,
};

export const greyhavenRoutes: readonly Readonly<RailwayRoute>[] = [greyhavenToNorthbridge];

export function nextDepartureMinute(route: RailwayRoute, currentMinute: number): number {
  return (Math.floor(currentMinute / route.intervalMinutes) + 1) * route.intervalMinutes;
}

export function ticketItemId(route: RailwayRoute): string {
  return `ticket:${route.id}`;
}

export function issueTicket(inventory: Inventory, route: RailwayRoute): Inventory {
  const id = ticketItemId(route);
  return inventory[id] ? inventory : addItem(inventory, id);
}

export function boardingWindow(route: RailwayRoute, currentMinute: number) {
  const departure = nextDepartureMinute(route, currentMinute);
  const opensAt = departure - route.boardingMinutes;
  return { departure, opensAt, isOpen: currentMinute >= opensAt };
}

export type BoardingResult =
  | { kind: 'waiting'; opensAt: number }
  | { kind: 'ticket-required' }
  | { kind: 'confirmed'; departure: number };

export function checkBoarding(
  route: RailwayRoute,
  currentMinute: number,
  inventory: Inventory,
): BoardingResult {
  const window = boardingWindow(route, currentMinute);
  if (!window.isOpen) return { kind: 'waiting', opensAt: window.opensAt };
  if (!inventory[ticketItemId(route)]) return { kind: 'ticket-required' };
  return { kind: 'confirmed', departure: window.departure };
}
