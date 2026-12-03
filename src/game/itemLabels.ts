import { railwayRoutes, ticketItemId } from "../domain/railway";

export const ITEM_LABELS: Record<string, string> = {
  notes: "Field notes",
  token: "Brass token",
  ...Object.fromEntries(
    railwayRoutes.map((route) => [ticketItemId(route), `Ticket to ${route.destination}`]),
  ),
};
