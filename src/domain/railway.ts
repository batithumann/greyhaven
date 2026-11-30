import { addItem, type Inventory } from './inventory';

type RailwayRoute = {
  id: string;
  origin: string;
  destination: string;
  intervalMinutes: number;
};

export const greyhavenToNorthbridge: Readonly<RailwayRoute> = {
  id: 'greyhaven-northbridge',
  origin: 'Greyhaven',
  destination: 'Northbridge',
  intervalMinutes: 60,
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
