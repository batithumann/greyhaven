# Greyhaven architecture

Stack: TypeScript, Phaser 4.2 (`phaser` npm), React 19, Vite 6, Jest (`npm test`). Run with `npm run dev`; production check is `npm run build` (`tsc -b && vite build`).

## Layout

```
src/app/          React shell, HUD, ticket overlay, snapshot types
src/game/         Phaser.Game bootstrap and scenes
src/domain/       Pure rules + *.test.ts (no Phaser imports)
docs/             GDD, ROADMAP, DECISIONS
```

| Path | Role |
| --- | --- |
| `src/main.tsx` | React mount |
| `src/app/App.tsx` | HUD; `GameSnapshot` / `TownSnapshot` / `Dialogue`; ticket overlay |
| `src/app/styles.css` | App chrome (not the 320×200 game canvas) |
| `src/game/PhaserGame.tsx` | Creates `GameSession`, 320×200 `pixelArt` game, Arcade Physics, FIT scale; advances clock on `PRE_STEP` unless `clockFrozen`; publishes `{ ...townSnapshot, worldMinute }` to React |
| `src/game/GameSession.ts` | Session clock, inventory, `townId`, boarded train |
| `src/game/towns.ts` | Handcrafted Greyhaven and Northbridge layouts |
| `src/game/scenes/TownScene.ts` | Shared town renderer: collisions, interactables, ticket door, boarding |
| `src/game/scenes/JourneyScene.ts` | Wait-for-departure screen, then countryside animation |
| `src/domain/worldClock.ts` | `WorldClock`, `worldTimeAt`, `setTotalMinutes`; rate from 30 real minutes per game day |
| `src/domain/inventory.ts` | Immutable `Record<id, count>`; `addItem`, `removeItem`, `inventoryToList` |
| `src/domain/interaction.ts` | `findFacingTarget` — forward cone, not nearest-object |
| `src/domain/railway.ts` | Route data, tickets, timetable, boarding, `useTicket`, `arrivalMinute` |
| `src/domain/*.test.ts` | Jest coverage for the modules above |

Town geometry is drawn in `TownScene` (placeholder rectangles). Tiled is allowed later, not used yet.

## Domain contracts

**Clock.** `totalMinutes` is the source of truth. Display with `worldTimeAt` / `formatClock`. Use `advanceRealTime` for play; `setTotalMinutes` when a journey arrives. Clock keeps running during dialogue and the departure wait; it freezes during the countryside animation.

**Inventory.** Lives on `GameSession`. Tickets are items `ticket:${route.id}`. `issueTicket` is idempotent. `useTicket` runs at departure. Labels: `src/game/itemLabels.ts`.

**Railway (current data).** Only `greyhavenToNorthbridge`: interval 60, boarding 5, travel 60 game minutes. Confirmed boarding starts `JourneyScene`. Ticket is consumed when the clock reaches departure. Arrival sets the clock to `departure + travelMinutes` and starts `TownScene` for `destinationTownId`. Return service is not implemented yet.

**Interaction.** Targets need `{ x, y, radius }`. A target counts if it is more forward than sideways, within `radius`, and nearest among those. Interactables are solid; collectibles remove their obstacle on pickup.

## Phaser / React boundary

- Scenes report a `TownSnapshot` (inventory labels, message, dialogue, ticket office, place names).
- `PhaserGame` owns `GameSession` and merges `worldMinute`.
- React never steps the simulation; it renders HUD and the ticket overlay.
- Ticket office: player walks north into the TICKETS door (`DOOR_WIDTH`); scene sets `ticketOffice` and skips world movement until Esc or after confirm.

Do not couple timetable math or ticket issue to `TownScene` internals. New towns/routes should extend route/town data and reusable scene setup, not copy-paste boarding formulas.

## Prototype numbers (provisional — D-016)

- Viewport 320×200; town 640×416; player 16×16; speed 65; feet collider ~10×7 offset (3, 9).
- Buildings in the current map: 48×40 ordinary, 64×40–44 larger (ticket office 48×40).
- Platform train visibility follows `boardingWindow(...).isOpen`.

Prefer these while iterating; do not treat them as final art pipeline values.

## Tests to extend

| Change | Tests |
| --- | --- |
| Clock / travel time skip / set-on-arrival | `worldClock.test.ts` |
| Routes, departures, tickets, boarding, ticket use | `railway.test.ts` |
| Facing / interact radius | `interaction.test.ts` |
| Item stacking / labels | `inventory.test.ts` |

Scene-only presentation usually needs no Jest file; domain behavior always does.
