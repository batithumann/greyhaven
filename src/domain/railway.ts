import { addItem, removeItem, type Inventory } from './inventory';

export type RailwayRoute = {
  id: string;
  origin: string;
  destination: string;
  originTownId: string;
  destinationTownId: string;
  direction: 'east' | 'west';
  intervalMinutes: number;
  departureOffsetMinutes: number;
  boardingMinutes: number;
  travelMinutes: number;
};

const eastboundSchedule = {
  direction: 'east',
  intervalMinutes: 60,
  departureOffsetMinutes: 0,
  boardingMinutes: 10,
  travelMinutes: 20,
} as const;

const westboundSchedule = { ...eastboundSchedule, direction: 'west', departureOffsetMinutes: 30 } as const;
const TRAIN_MOVEMENT_MINUTES = 1;

export const greyhavenToNorthbridge: Readonly<RailwayRoute> = {
  ...eastboundSchedule,
  id: 'greyhaven-northbridge',
  origin: 'Greyhaven',
  destination: 'Northbridge',
  originTownId: 'greyhaven',
  destinationTownId: 'northbridge',
};

export const northbridgeToGreyhaven: Readonly<RailwayRoute> = {
  ...westboundSchedule,
  id: 'northbridge-greyhaven',
  origin: 'Northbridge',
  destination: 'Greyhaven',
  originTownId: 'northbridge',
  destinationTownId: 'greyhaven',
};

export const northbridgeToEastwick: Readonly<RailwayRoute> = {
  ...eastboundSchedule,
  id: 'northbridge-eastwick',
  origin: 'Northbridge',
  destination: 'Eastwick',
  originTownId: 'northbridge',
  destinationTownId: 'eastwick',
};

export const eastwickToNorthbridge: Readonly<RailwayRoute> = {
  ...westboundSchedule,
  id: 'eastwick-northbridge',
  origin: 'Eastwick',
  destination: 'Northbridge',
  originTownId: 'eastwick',
  destinationTownId: 'northbridge',
};

export const eastwickToBrackwater: Readonly<RailwayRoute> = {
  ...eastboundSchedule,
  id: 'eastwick-brackwater',
  origin: 'Eastwick',
  destination: 'Brackwater',
  originTownId: 'eastwick',
  destinationTownId: 'brackwater',
};

export const brackwaterToEastwick: Readonly<RailwayRoute> = {
  ...westboundSchedule,
  id: 'brackwater-eastwick',
  origin: 'Brackwater', destination: 'Eastwick',
  originTownId: 'brackwater', destinationTownId: 'eastwick',
};

export const brackwaterToBlackReef: Readonly<RailwayRoute> = {
  ...eastboundSchedule,
  id: 'brackwater-black-reef',
  origin: 'Brackwater', destination: 'Black Reef',
  originTownId: 'brackwater', destinationTownId: 'black-reef',
};

export const blackReefToBrackwater: Readonly<RailwayRoute> = {
  ...westboundSchedule,
  id: 'black-reef-brackwater',
  origin: 'Black Reef', destination: 'Brackwater',
  originTownId: 'black-reef', destinationTownId: 'brackwater',
};

export const railwayRoutes: readonly Readonly<RailwayRoute>[] = [
  greyhavenToNorthbridge,
  northbridgeToGreyhaven,
  northbridgeToEastwick,
  eastwickToNorthbridge,
  eastwickToBrackwater,
  brackwaterToEastwick,
  brackwaterToBlackReef,
  blackReefToBrackwater,
];

export function routesFrom(originTownId: string): readonly Readonly<RailwayRoute>[] {
  return railwayRoutes.filter((route) => route.originTownId === originTownId);
}

export type RailwayMapTown = { id: string; name: string };
export type RailwayMapConnection = { from: string; to: string };

// The map represents physical connections once, even when trains run both ways.
export function railwayMapNetwork(routes: readonly Readonly<RailwayRoute>[] = railwayRoutes): {
  towns: RailwayMapTown[];
  connections: RailwayMapConnection[];
} {
  const towns = new Map<string, string>();
  const connections = new Map<string, RailwayMapConnection>();
  for (const route of routes) {
    towns.set(route.originTownId, route.origin);
    towns.set(route.destinationTownId, route.destination);
    const key = [route.originTownId, route.destinationTownId].sort().join(':');
    if (!connections.has(key)) {
      connections.set(key, { from: route.originTownId, to: route.destinationTownId });
    }
  }
  return {
    towns: [...towns].map(([id, name]) => ({ id, name })),
    connections: [...connections.values()],
  };
}

export function routeById(id: string): Readonly<RailwayRoute> | undefined {
  return railwayRoutes.find((route) => route.id === id);
}

export function nextDepartureMinute(route: RailwayRoute, currentMinute: number): number {
  const { departureOffsetMinutes: offset, intervalMinutes: interval } = route;
  const elapsedIntervals = Math.floor((currentMinute - offset) / interval);
  return offset + (elapsedIntervals + 1) * interval;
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

// The first game minute of the boarding window is the approach to the platform.
export function trainApproachProgress(route: RailwayRoute, preciseMinute: number): number | null {
  const window = boardingWindow(route, preciseMinute);
  return window.isOpen ? Math.min(1, (preciseMinute - window.opensAt) / TRAIN_MOVEMENT_MINUTES) : null;
}

export function trainDepartureProgress(route: RailwayRoute, preciseMinute: number): number | null {
  const lastDeparture = nextDepartureMinute(route, preciseMinute) - route.intervalMinutes;
  const elapsed = preciseMinute - lastDeparture;
  return elapsed < TRAIN_MOVEMENT_MINUTES ? elapsed / TRAIN_MOVEMENT_MINUTES : null;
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
