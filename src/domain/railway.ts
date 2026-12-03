import { addItem, removeItem, type Inventory } from './inventory';

export type RailwayRoute = {
  id: string;
  origin: string;
  destination: string;
  originTownId: string;
  destinationTownId: string;
  intervalMinutes: number;
  boardingMinutes: number;
  travelMinutes: number;
};

export const greyhavenToNorthbridge: Readonly<RailwayRoute> = {
  id: 'greyhaven-northbridge',
  origin: 'Greyhaven',
  destination: 'Northbridge',
  originTownId: 'greyhaven',
  destinationTownId: 'northbridge',
  intervalMinutes: 60,
  boardingMinutes: 10,
  travelMinutes: 60,
};

export const northbridgeToGreyhaven: Readonly<RailwayRoute> = {
  id: 'northbridge-greyhaven',
  origin: 'Northbridge',
  destination: 'Greyhaven',
  originTownId: 'northbridge',
  destinationTownId: 'greyhaven',
  intervalMinutes: 60,
  boardingMinutes: 10,
  travelMinutes: 60,
};

export const northbridgeToEastwick: Readonly<RailwayRoute> = {
  id: 'northbridge-eastwick',
  origin: 'Northbridge',
  destination: 'Eastwick',
  originTownId: 'northbridge',
  destinationTownId: 'eastwick',
  intervalMinutes: 60,
  boardingMinutes: 10,
  travelMinutes: 60,
};

export const eastwickToNorthbridge: Readonly<RailwayRoute> = {
  id: 'eastwick-northbridge',
  origin: 'Eastwick',
  destination: 'Northbridge',
  originTownId: 'eastwick',
  destinationTownId: 'northbridge',
  intervalMinutes: 60,
  boardingMinutes: 10,
  travelMinutes: 60,
};

export const railwayRoutes: readonly Readonly<RailwayRoute>[] = [
  greyhavenToNorthbridge,
  northbridgeToGreyhaven,
  northbridgeToEastwick,
  eastwickToNorthbridge,
];

export function routesFrom(originTownId: string): readonly Readonly<RailwayRoute>[] {
  return railwayRoutes.filter((route) => route.originTownId === originTownId);
}

export function routeById(id: string): Readonly<RailwayRoute> | undefined {
  return railwayRoutes.find((route) => route.id === id);
}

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

export function useTicket(inventory: Inventory, route: RailwayRoute): Inventory {
  return removeItem(inventory, ticketItemId(route));
}

export function arrivalMinute(route: RailwayRoute, departureMinute: number): number {
  return departureMinute + route.travelMinutes;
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
